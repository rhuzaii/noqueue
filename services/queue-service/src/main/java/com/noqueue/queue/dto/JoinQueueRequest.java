package com.noqueue.queue.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.UUID;

@Data
public class JoinQueueRequest {
    @NotNull private UUID queueId;
    private String customerName;
    private String customerPhone;
}
