package com.noqueue.discovery.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class BusinessSearchResult {
    private String businessId;
    private String locationId;
    private String name;
    private String category;
    private String description;
    private String address;
    private String city;
    private boolean isOpen;
    private Double latitude;
    private Double longitude;
    private Double distanceKm;
    private Integer currentWaitMinutes;
    private Integer waitingCount;
}
