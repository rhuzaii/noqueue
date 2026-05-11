package com.noqueue.discovery.controller;

import com.noqueue.discovery.dto.BusinessSearchResult;
import com.noqueue.discovery.service.DiscoveryService;
import com.noqueue.shared.dto.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/businesses")
@RequiredArgsConstructor
public class DiscoveryController {

    private final DiscoveryService discoveryService;

    @GetMapping("/nearby")
    public ResponseEntity<ApiResponse<List<BusinessSearchResult>>> findNearby(
            @RequestParam double lat,
            @RequestParam double lon,
            @RequestParam(defaultValue = "10") double radius,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "20") int limit) {
        int safeLimit = Math.min(limit, 50);
        return ResponseEntity.ok(ApiResponse.ok(
                discoveryService.findNearby(lat, lon, radius, category, q, safeLimit)));
    }
}
