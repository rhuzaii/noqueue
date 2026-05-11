package com.noqueue.business.service.impl;

import com.noqueue.business.domain.Business;
import com.noqueue.business.domain.BusinessLocation;
import com.noqueue.business.dto.AddLocationRequest;
import com.noqueue.business.dto.BusinessResponse;
import com.noqueue.business.dto.RegisterBusinessRequest;
import com.noqueue.business.repository.BusinessLocationRepository;
import com.noqueue.business.repository.BusinessRepository;
import com.noqueue.business.service.BusinessService;
import com.noqueue.shared.exception.ForbiddenException;
import com.noqueue.shared.exception.NotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.opensearch.client.opensearch.OpenSearchClient;
import org.opensearch.client.opensearch.core.IndexRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class BusinessServiceImpl implements BusinessService {

    private static final String OS_INDEX = "business_locations";

    private final BusinessRepository businessRepository;
    private final BusinessLocationRepository locationRepository;
    private final OpenSearchClient openSearchClient;

    @Override
    @Transactional
    public BusinessResponse registerBusiness(UUID ownerId, RegisterBusinessRequest request) {
        Business business = Business.builder()
                .ownerId(ownerId)
                .name(request.getName())
                .category(request.getCategory())
                .description(request.getDescription())
                .email(request.getEmail())
                .phone(request.getPhone())
                .website(request.getWebsite())
                .build();
        return toResponse(businessRepository.save(business));
    }

    @Override
    public BusinessResponse getBusiness(UUID businessId) {
        return toResponse(findById(businessId));
    }

    @Override
    public List<BusinessResponse> getMyBusinesses(UUID ownerId) {
        return businessRepository.findByOwnerId(ownerId).stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public BusinessResponse addLocation(UUID ownerId, AddLocationRequest request) {
        Business business = findById(request.getBusinessId());
        if (!business.getOwnerId().equals(ownerId)) {
            throw new ForbiddenException("You do not own this business");
        }

        BusinessLocation location = BusinessLocation.builder()
                .business(business)
                .address(request.getAddress())
                .city(request.getCity())
                .state(request.getState())
                .country(request.getCountry())
                .zipCode(request.getZipCode())
                .phone(request.getPhone())
                .latitude(request.getLatitude())
                .longitude(request.getLongitude())
                .build();

        location = locationRepository.save(location);
        indexLocationInOpenSearch(business, location);

        business.getLocations().add(location);
        return toResponse(business);
    }

    // ── helpers ──────────────────────────────────────────────────────────────

    private Business findById(UUID id) {
        return businessRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Business not found: " + id));
    }

    private void indexLocationInOpenSearch(Business business, BusinessLocation location) {
        try {
            Map<String, Object> doc = new HashMap<>();
            doc.put("businessId", business.getId().toString());
            doc.put("locationId", location.getId().toString());
            doc.put("name", business.getName());
            doc.put("category", business.getCategory());
            doc.put("description", business.getDescription());
            doc.put("address", location.getAddress());
            doc.put("city", location.getCity());
            doc.put("isOpen", location.isOpen());
            doc.put("currentWaitMinutes", 0);
            doc.put("waitingCount", 0);

            if (location.getLatitude() != null && location.getLongitude() != null) {
                Map<String, Double> geoPoint = new HashMap<>();
                geoPoint.put("lat", location.getLatitude().doubleValue());
                geoPoint.put("lon", location.getLongitude().doubleValue());
                doc.put("location", geoPoint);
            }

            IndexRequest<Map<String, Object>> indexRequest = IndexRequest.of(r -> r
                    .index(OS_INDEX)
                    .id(location.getId().toString())
                    .document(doc)
            );
            openSearchClient.index(indexRequest);
            log.info("Indexed location {} in OpenSearch", location.getId());
        } catch (Exception e) {
            log.warn("Failed to index location in OpenSearch: {}", e.getMessage());
        }
    }

    private BusinessResponse toResponse(Business b) {
        List<BusinessResponse.LocationDto> locationDtos = b.getLocations().stream()
                .map(l -> BusinessResponse.LocationDto.builder()
                        .id(l.getId())
                        .address(l.getAddress())
                        .city(l.getCity())
                        .state(l.getState())
                        .country(l.getCountry())
                        .zipCode(l.getZipCode())
                        .phone(l.getPhone())
                        .latitude(l.getLatitude() != null ? l.getLatitude().doubleValue() : null)
                        .longitude(l.getLongitude() != null ? l.getLongitude().doubleValue() : null)
                        .isActive(l.isActive())
                        .isOpen(l.isOpen())
                        .build())
                .collect(Collectors.toList());

        return BusinessResponse.builder()
                .id(b.getId())
                .ownerId(b.getOwnerId())
                .name(b.getName())
                .category(b.getCategory())
                .description(b.getDescription())
                .email(b.getEmail())
                .phone(b.getPhone())
                .website(b.getWebsite())
                .status(b.getStatus())
                .verified(b.isVerified())
                .locations(locationDtos)
                .createdAt(b.getCreatedAt())
                .build();
    }
}
