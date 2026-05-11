package com.noqueue.analytics.consumer;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.noqueue.analytics.domain.AnalyticsEvent;
import com.noqueue.analytics.repository.AnalyticsEventRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import java.util.UUID;

@Slf4j
@Component
@RequiredArgsConstructor
public class AnalyticsEventConsumer {

    private final AnalyticsEventRepository analyticsEventRepository;
    private final ObjectMapper objectMapper;

    @KafkaListener(topics = "queue.joined", groupId = "analytics-service")
    public void handleQueueJoined(String payload) {
        processEvent(payload, "JOINED");
    }

    @KafkaListener(topics = "queue.left", groupId = "analytics-service")
    public void handleQueueLeft(String payload) {
        processEvent(payload, "LEFT");
    }

    @KafkaListener(topics = "queue.customer.called", groupId = "analytics-service")
    public void handleCustomerCalled(String payload) {
        processEvent(payload, "CALLED");
    }

    @KafkaListener(topics = "queue.entry.completed", groupId = "analytics-service")
    public void handleEntryCompleted(String payload) {
        processEvent(payload, "COMPLETED");
    }

    @KafkaListener(topics = "queue.entry.skipped", groupId = "analytics-service")
    public void handleEntrySkipped(String payload) {
        processEvent(payload, "SKIPPED");
    }

    private void processEvent(String payload, String eventType) {
        try {
            JsonNode root = objectMapper.readTree(payload);

            UUID queueId = parseUuid(root, "queueId");
            UUID businessId = parseUuid(root, "businessId");
            UUID userId = parseUuid(root, "userId");
            UUID entryId = parseUuid(root, "entryId");

            Integer tokenNumber = root.hasNonNull("tokenNumber")
                    ? root.get("tokenNumber").asInt()
                    : null;

            Integer waitMinutes = root.hasNonNull("actualWaitMinutes")
                    ? root.get("actualWaitMinutes").asInt()
                    : null;

            Integer serviceMinutes = root.hasNonNull("actualServiceMinutes")
                    ? root.get("actualServiceMinutes").asInt()
                    : null;

            AnalyticsEvent event = AnalyticsEvent.builder()
                    .queueId(queueId)
                    .businessId(businessId)
                    .userId(userId)
                    .entryId(entryId)
                    .tokenNumber(tokenNumber)
                    .eventType(eventType)
                    .waitMinutes(waitMinutes)
                    .serviceMinutes(serviceMinutes)
                    .rawPayload(payload)
                    .build();

            analyticsEventRepository.save(event);
            log.debug("Saved analytics event: type={}, queueId={}, businessId={}", eventType, queueId, businessId);

        } catch (Exception e) {
            log.error("Failed to process analytics event: type={}, payload={}, error={}",
                    eventType, payload, e.getMessage(), e);
        }
    }

    private UUID parseUuid(JsonNode root, String fieldName) {
        try {
            if (root.hasNonNull(fieldName)) {
                return UUID.fromString(root.get(fieldName).asText());
            }
        } catch (IllegalArgumentException e) {
            log.warn("Invalid UUID for field '{}': {}", fieldName, root.get(fieldName));
        }
        return null;
    }
}
