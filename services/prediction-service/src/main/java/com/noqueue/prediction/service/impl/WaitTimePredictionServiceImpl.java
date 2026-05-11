package com.noqueue.prediction.service.impl;

import com.noqueue.prediction.dto.PredictionRequest;
import com.noqueue.prediction.dto.PredictionResponse;
import com.noqueue.prediction.model.FormulaPredictionModel;
import com.noqueue.prediction.service.WaitTimePredictionService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.LocalDateTime;

@Slf4j
@Service
@RequiredArgsConstructor
public class WaitTimePredictionServiceImpl implements WaitTimePredictionService {

    private final FormulaPredictionModel formulaPredictionModel;
    private final StringRedisTemplate redisTemplate;

    @Override
    public PredictionResponse predict(PredictionRequest request) {
        LocalDateTime now = LocalDateTime.now();
        int hour = now.getHour();
        int minuteBucket = now.getMinute() / 30;  // 0 or 1

        String cacheKey = String.format("prediction:%s:%d:%d:%d",
                request.getQueueId(),
                request.getPosition(),
                hour,
                minuteBucket);

        // Check Redis cache
        String cached = redisTemplate.opsForValue().get(cacheKey);
        if (cached != null) {
            try {
                int cachedWait = Integer.parseInt(cached);
                return PredictionResponse.builder()
                        .queueId(request.getQueueId())
                        .position(request.getPosition())
                        .estimatedWaitMinutes(cachedWait)
                        .formula("cached")
                        .cachedResult(true)
                        .build();
            } catch (NumberFormatException e) {
                log.warn("Failed to parse cached value for key {}: {}", cacheKey, cached);
            }
        }

        // Compute formula result
        int formulaResult = formulaPredictionModel.predict(
                request.getPosition(),
                request.getActiveStaff(),
                request.getAvgServiceMinutes()
        );

        int finalResult;
        String formulaDescription;

        if (request.getHistoricalAvg() != null) {
            // Blend: 70% formula + 30% historical
            finalResult = (int) Math.round(formulaResult * 0.70 + request.getHistoricalAvg() * 0.30);
            formulaDescription = String.format(
                    "blend(formula=%.0f*0.70 + historical=%.1f*0.30)", (double) formulaResult, request.getHistoricalAvg());
        } else {
            finalResult = formulaResult;
            formulaDescription = String.format(
                    "ceil(%d/%d)*%d * busyFactor",
                    request.getPosition(), request.getActiveStaff(), request.getAvgServiceMinutes());
        }

        // Store in Redis with 30s TTL
        try {
            redisTemplate.opsForValue().set(cacheKey, String.valueOf(finalResult), Duration.ofSeconds(30));
        } catch (Exception e) {
            log.warn("Failed to cache prediction result: {}", e.getMessage());
        }

        return PredictionResponse.builder()
                .queueId(request.getQueueId())
                .position(request.getPosition())
                .estimatedWaitMinutes(finalResult)
                .formula(formulaDescription)
                .cachedResult(false)
                .build();
    }
}
