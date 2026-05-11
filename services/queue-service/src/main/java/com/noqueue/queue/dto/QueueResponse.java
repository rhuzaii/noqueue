package com.noqueue.queue.dto;

import lombok.Builder;
import lombok.Data;

import java.time.Instant;
import java.util.UUID;

@Data
@Builder
public class QueueResponse {
    private UUID id;
    private UUID businessId;
    private UUID locationId;
    private String name;
    private String status;
    private Integer currentToken;
    private Integer nextToken;
    private Integer maxCapacity;
    private Integer avgServiceTimeMinutes;
    private Integer activeStaffCount;
    private Long waitingCount;
    private Instant createdAt;
}
