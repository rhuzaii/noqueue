package com.noqueue.analytics.service;

import com.noqueue.analytics.dto.BusinessAnalyticsResponse;

import java.time.Instant;
import java.util.UUID;

public interface AnalyticsService {

    BusinessAnalyticsResponse getBusinessAnalytics(UUID businessId, Instant from, Instant to);
}
