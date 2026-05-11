package com.noqueue.analytics.controller;

import com.noqueue.analytics.dto.BusinessAnalyticsResponse;
import com.noqueue.analytics.service.AnalyticsService;
import com.noqueue.shared.dto.ApiResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.UUID;

@Slf4j
@RestController
@RequestMapping("/api/v1/analytics")
@RequiredArgsConstructor
public class AnalyticsController {

    private final AnalyticsService analyticsService;

    @GetMapping("/business/{businessId}")
    public ResponseEntity<ApiResponse<BusinessAnalyticsResponse>> getBusinessAnalytics(
            @PathVariable UUID businessId,
            @RequestParam(required = false, defaultValue = "7") int days,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestHeader(value = "X-User-Id", required = false) String userId,
            @RequestHeader(value = "X-User-Role", required = false) String userRole) {

        if (userRole == null || (!userRole.equals("BUSINESS_OWNER") && !userRole.equals("ADMIN"))) {
            return ResponseEntity.status(403)
                    .body(ApiResponse.error("Access denied: insufficient role"));
        }

        Instant fromInstant;
        Instant toInstant;

        if (from != null && to != null) {
            fromInstant = from.atStartOfDay(ZoneOffset.UTC).toInstant();
            toInstant = to.plusDays(1).atStartOfDay(ZoneOffset.UTC).toInstant();
        } else {
            toInstant = Instant.now();
            fromInstant = LocalDate.now(ZoneOffset.UTC)
                    .minusDays(days - 1L)
                    .atStartOfDay(ZoneOffset.UTC)
                    .toInstant();
        }

        log.debug("Fetching analytics for businessId={}, from={}, to={}", businessId, fromInstant, toInstant);

        BusinessAnalyticsResponse response = analyticsService.getBusinessAnalytics(businessId, fromInstant, toInstant);
        return ResponseEntity.ok(ApiResponse.ok(response));
    }
}
