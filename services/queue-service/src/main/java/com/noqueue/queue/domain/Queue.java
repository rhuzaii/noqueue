package com.noqueue.queue.domain;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.UUID;

@Entity
@Table(name = "queues")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Queue {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "business_id", nullable = false)
    private UUID businessId;

    @Column(name = "location_id")
    private UUID locationId;

    @Column(name = "service_id")
    private UUID serviceId;

    @Column(nullable = false)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private QueueStatus status = QueueStatus.OPEN;

    @Column(name = "current_token")
    @Builder.Default
    private Integer currentToken = 0;

    @Column(name = "next_token")
    @Builder.Default
    private Integer nextToken = 0;

    @Column(name = "max_capacity")
    @Builder.Default
    private Integer maxCapacity = 500;

    @Column(name = "avg_service_time_minutes")
    @Builder.Default
    private Integer avgServiceTimeMinutes = 10;

    @Column(name = "active_staff_count")
    @Builder.Default
    private Integer activeStaffCount = 1;

    @Column(name = "opens_at")
    private LocalTime opensAt;

    @Column(name = "closes_at")
    private LocalTime closesAt;

    @Column(name = "queue_date")
    @Builder.Default
    private LocalDate date = LocalDate.now();

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private Instant updatedAt;
}
