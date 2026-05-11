package com.noqueue.discovery.service.impl;

import com.noqueue.discovery.dto.BusinessSearchResult;
import com.noqueue.discovery.service.DiscoveryService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.opensearch.client.opensearch.OpenSearchClient;
import org.opensearch.client.opensearch._types.GeoDistanceType;
import org.opensearch.client.opensearch._types.SortOrder;
import org.opensearch.client.opensearch._types.FieldValue;
import org.opensearch.client.opensearch._types.query_dsl.*;
import org.opensearch.client.opensearch.core.SearchRequest;
import org.opensearch.client.opensearch.core.SearchResponse;
import org.opensearch.client.opensearch.core.search.Hit;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class DiscoveryServiceImpl implements DiscoveryService {

    private static final String INDEX = "business_locations";
    private final OpenSearchClient openSearchClient;

    @Override
    public List<BusinessSearchResult> findNearby(double lat, double lon, double radiusKm,
                                                  String category, String q, int limit) {
        try {
            List<Query> filters = new ArrayList<>();

            // Geo distance filter
            filters.add(Query.of(qb -> qb.geoDistance(gd -> gd
                    .field("location")
                    .location(gl -> gl.latlon(ll -> ll.lat(lat).lon(lon)))
                    .distance(radiusKm + "km")
                    .distanceType(GeoDistanceType.Arc)
            )));

            if (category != null && !category.isBlank()) {
                filters.add(Query.of(qb -> qb.term(t -> t.field("category").value(FieldValue.of(category)))));
            }

            Query mainQuery;
            if (q != null && !q.isBlank()) {
                Query textQuery = Query.of(qb -> qb.multiMatch(mm -> mm
                        .query(q)
                        .fields(List.of("name^2", "description", "tags"))
                ));
                filters.add(textQuery);
                mainQuery = Query.of(qb -> qb.bool(b -> b.must(filters)));
            } else {
                mainQuery = Query.of(qb -> qb.bool(b -> b.filter(filters)));
            }

            SearchRequest request = SearchRequest.of(r -> r
                    .index(INDEX)
                    .query(mainQuery)
                    .size(limit)
                    .sort(s -> s.geoDistance(gd -> gd
                            .field("location")
                            .location(gl -> gl.latlon(ll -> ll.lat(lat).lon(lon)))
                            .order(SortOrder.Asc)
                    ))
            );

            SearchResponse<Map> response = openSearchClient.search(request, Map.class);

            return response.hits().hits().stream()
                    .map(this::hitToResult)
                    .filter(Objects::nonNull)
                    .collect(Collectors.toList());

        } catch (Exception e) {
            log.error("OpenSearch query failed: {}", e.getMessage());
            return List.of();
        }
    }

    @SuppressWarnings("unchecked")
    private BusinessSearchResult hitToResult(Hit<Map> hit) {
        try {
            Map<String, Object> src = hit.source();
            if (src == null) return null;

            Map<String, Object> loc = (Map<String, Object>) src.get("location");
            Double latitude = loc != null ? ((Number) loc.getOrDefault("lat", 0)).doubleValue() : null;
            Double longitude = loc != null ? ((Number) loc.getOrDefault("lon", 0)).doubleValue() : null;

            return BusinessSearchResult.builder()
                    .businessId((String) src.get("businessId"))
                    .locationId((String) src.get("locationId"))
                    .name((String) src.get("name"))
                    .category((String) src.get("category"))
                    .description((String) src.get("description"))
                    .address((String) src.get("address"))
                    .city((String) src.get("city"))
                    .isOpen(Boolean.TRUE.equals(src.get("isOpen")))
                    .latitude(latitude)
                    .longitude(longitude)
                    .currentWaitMinutes(src.get("currentWaitMinutes") != null
                            ? ((Number) src.get("currentWaitMinutes")).intValue() : 0)
                    .waitingCount(src.get("waitingCount") != null
                            ? ((Number) src.get("waitingCount")).intValue() : 0)
                    .build();
        } catch (Exception e) {
            log.warn("Failed to map hit to BusinessSearchResult: {}", e.getMessage());
            return null;
        }
    }
}
