package com.noqueue.prediction.dto;

import lombok.Data;

@Data
public class PredictionRequest {
    private String queueId;
    private int position;
    private int activeStaff = 1;
    private int avgServiceMinutes = 10;
    private Double historicalAvg;
}
