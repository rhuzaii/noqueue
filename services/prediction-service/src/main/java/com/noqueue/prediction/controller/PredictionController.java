package com.noqueue.prediction.controller;

import com.noqueue.prediction.dto.PredictionRequest;
import com.noqueue.prediction.dto.PredictionResponse;
import com.noqueue.prediction.service.WaitTimePredictionService;
import com.noqueue.shared.dto.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/predictions")
@RequiredArgsConstructor
public class PredictionController {

    private final WaitTimePredictionService predictionService;

    @GetMapping("/wait-time")
    public ResponseEntity<ApiResponse<PredictionResponse>> getWaitTimeGet(
            @RequestParam String queueId,
            @RequestParam int position,
            @RequestParam(defaultValue = "1") int activeStaff,
            @RequestParam(defaultValue = "10") int avgServiceMinutes,
            @RequestParam(required = false) Double historicalAvg) {
        PredictionRequest request = new PredictionRequest();
        request.setQueueId(queueId);
        request.setPosition(position);
        request.setActiveStaff(activeStaff);
        request.setAvgServiceMinutes(avgServiceMinutes);
        request.setHistoricalAvg(historicalAvg);
        return ResponseEntity.ok(ApiResponse.ok(predictionService.predict(request)));
    }

    @PostMapping("/wait-time")
    public ResponseEntity<ApiResponse<PredictionResponse>> getWaitTimePost(
            @RequestBody PredictionRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(predictionService.predict(request)));
    }
}
