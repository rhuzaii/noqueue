package com.noqueue.discovery.service;

import com.noqueue.discovery.dto.BusinessSearchResult;

import java.util.List;

public interface DiscoveryService {
    List<BusinessSearchResult> findNearby(double lat, double lon, double radiusKm, String category, String q, int limit);
}
