package com.noqueue.analytics.service.impl;

import com.noqueue.analytics.domain.AnalyticsEvent;
import com.noqueue.analytics.dto.BusinessAnalyticsResponse;
import com.noqueue.analytics.repository.AnalyticsEventRepository;
import com.noqueue.analytics.service.AnalyticsService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AnalyticsServiceImpl implements AnalyticsService {

    private final AnalyticsEventRepository analyticsEventRepository;

    @Override
    public BusinessAnalyticsResponse getBusinessAnalytics(UUID businessId, Instant from, Instant to) {
        long totalJoined = analyticsEventRepository
                .countByBusinessIdAndEventTypeAndOccurredAtBetween(businessId, "JOINED", from, to);
        long totalCompleted = analyticsEventRepository
                .countByBusinessIdAndEventTypeAndOccurredAtBetween(businessId, "COMPLETED", from, to);
        long totalAbandoned = analyticsEventRepository
                .countByBusinessIdAndEventTypeAndOccurredAtBetween(businessId, "LEFT", from, to);
        long totalSkipped = analyticsEventRepository
                .countByBusinessIdAndEventTypeAndOccurredAtBetween(businessId, "SKIPPED", from, to);

        double completionRate = totalJoined > 0
                ? (double) totalCompleted / totalJoined * 100.0
                : 0.0;
        double abandonmentRate = totalJoined > 0
                ? (double) totalAbandoned / totalJoined * 100.0
                : 0.0;

        Double avgWait = analyticsEventRepository.avgWaitMinutes(businessId, from, to);
        Double avgService = analyticsEventRepository.avgServiceMinutes(businessId, from, to);

        List<AnalyticsEvent> allEvents = analyticsEventRepository
                .findByBusinessIdAndOccurredAtBetweenOrderByOccurredAtAsc(businessId, from, to);

        Map<java.time.LocalDate, List<AnalyticsEvent>> byDate = allEvents.stream()
                .collect(Collectors.groupingBy(e ->
                        e.getOccurredAt().atZone(ZoneOffset.UTC).toLocalDate()));

        List<BusinessAnalyticsResponse.DailyStats> dailyStats = byDate.entrySet().stream()
                .sorted(Map.Entry.comparingByKey())
                .map(entry -> {
                    List<AnalyticsEvent> dayEvents = entry.getValue();

                    long dayJoined = dayEvents.stream()
                            .filter(e -> "JOINED".equals(e.getEventType()))
                            .count();
                    long dayCompleted = dayEvents.stream()
                            .filter(e -> "COMPLETED".equals(e.getEventType()))
                            .count();

                    double dayAvgWait = dayEvents.stream()
                            .filter(e -> "COMPLETED".equals(e.getEventType()) && e.getWaitMinutes() != null)
                            .mapToInt(AnalyticsEvent::getWaitMinutes)
                            .average()
                            .orElse(0.0);

                    return BusinessAnalyticsResponse.DailyStats.builder()
                            .date(entry.getKey())
                            .joined(dayJoined)
                            .completed(dayCompleted)
                            .avgWait(dayAvgWait)
                            .build();
                })
                .collect(Collectors.toList());

        return BusinessAnalyticsResponse.builder()
                .businessId(businessId)
                .from(from)
                .to(to)
                .totalJoined(totalJoined)
                .totalCompleted(totalCompleted)
                .totalAbandoned(totalAbandoned)
                .totalSkipped(totalSkipped)
                .completionRate(completionRate)
                .abandonmentRate(abandonmentRate)
                .avgWaitMinutes(avgWait != null ? avgWait : 0.0)
                .avgServiceMinutes(avgService != null ? avgService : 0.0)
                .dailyStats(dailyStats)
                .build();
    }
}
