package com.noqueue.prediction.service;

import com.noqueue.prediction.dto.PredictionRequest;
import com.noqueue.prediction.dto.PredictionResponse;

public interface WaitTimePredictionService {
    PredictionResponse predict(PredictionRequest request);
}
