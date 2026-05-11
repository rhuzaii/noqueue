package com.noqueue.analytics.dto;

import lombok.Builder;
import lombok.Data;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Data
@Builder
public class BusinessAnalyticsResponse {

    private UUID businessId;
    private Instant from;
    private Instant to;

    private long totalJoined;
    private long totalCompleted;
    private long totalAbandoned;
    private long totalSkipped;

    private double completionRate;
    private double abandonmentRate;

    private double avgWaitMinutes;
    private double avgServiceMinutes;

    private List<DailyStats> dailyStats;

    @Data
    @Builder
    public static class DailyStats {
        private LocalDate date;
        private long joined;
        private long completed;
        private double avgWait;
    }
}
