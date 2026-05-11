package com.noqueue.prediction.model;

public interface PredictionModel {
    int predict(int position, int activeStaff, int avgServiceMinutes);
}
