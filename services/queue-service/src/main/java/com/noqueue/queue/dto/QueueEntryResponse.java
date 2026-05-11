package com.noqueue.queue.dto;

import lombok.Builder;
import lombok.Data;

import java.time.Instant;
import java.util.UUID;

@Data
@Builder
public class QueueEntryResponse {
    private UUID id;
    private UUID queueId;
    private UUID userId;
    private String customerName;
    private Integer tokenNumber;
    private String status;
    private String entryType;
    private Integer position;
    private Integer estimatedWaitMinutes;
    private Instant joinedAt;
    private Instant calledAt;
    private Instant completedAt;
    private Integer actualWaitMinutes;
    private Integer actualServiceMinutes;
}
