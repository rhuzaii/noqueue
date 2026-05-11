package com.noqueue.queue.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.UUID;

@Data
public class CreateQueueRequest {
    @NotNull private UUID businessId;
    private UUID locationId;
    private UUID serviceId;
    @NotBlank private String name;
    private Integer maxCapacity;
    private Integer avgServiceTimeMinutes;
    private Integer activeStaffCount;
    private String opensAt;
    private String closesAt;
}
