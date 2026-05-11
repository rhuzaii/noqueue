package com.noqueue.business.dto;

import lombok.Builder;
import lombok.Data;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Data
@Builder
public class BusinessResponse {
    private UUID id;
    private UUID ownerId;
    private String name;
    private String category;
    private String description;
    private String email;
    private String phone;
    private String website;
    private String status;
    private boolean verified;
    private List<LocationDto> locations;
    private Instant createdAt;

    @Data
    @Builder
    public static class LocationDto {
        private UUID id;
        private String address;
        private String city;
        private String state;
        private String country;
        private String zipCode;
        private String phone;
        private Double latitude;
        private Double longitude;
        private boolean isActive;
        private boolean isOpen;
    }
}
