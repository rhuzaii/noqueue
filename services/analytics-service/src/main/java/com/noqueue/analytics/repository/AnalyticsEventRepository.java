package com.noqueue.analytics.repository;

import com.noqueue.analytics.domain.AnalyticsEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Repository
public interface AnalyticsEventRepository extends JpaRepository<AnalyticsEvent, UUID> {

    long countByBusinessIdAndEventTypeAndOccurredAtBetween(
            UUID businessId,
            String eventType,
            Instant from,
            Instant to
    );

    @Query("SELECT COALESCE(AVG(e.waitMinutes), 0) FROM AnalyticsEvent e " +
           "WHERE e.businessId = :businessId AND e.eventType = 'COMPLETED' " +
           "AND e.occurredAt BETWEEN :from AND :to")
    Double avgWaitMinutes(
            @Param("businessId") UUID businessId,
            @Param("from") Instant from,
            @Param("to") Instant to
    );

    @Query("SELECT COALESCE(AVG(e.serviceMinutes), 0) FROM AnalyticsEvent e " +
           "WHERE e.businessId = :businessId AND e.eventType = 'COMPLETED' " +
           "AND e.occurredAt BETWEEN :from AND :to")
    Double avgServiceMinutes(
            @Param("businessId") UUID businessId,
            @Param("from") Instant from,
            @Param("to") Instant to
    );

    List<AnalyticsEvent> findByBusinessIdAndOccurredAtBetweenOrderByOccurredAtAsc(
            UUID businessId,
            Instant from,
            Instant to
    );
}
