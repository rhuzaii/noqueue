package com.noqueue.prediction.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class PredictionResponse {
    private String queueId;
    private int position;
    private int estimatedWaitMinutes;
    private String formula;
    private boolean cachedResult;
}
