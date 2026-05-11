package com.noqueue.notification.consumer;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.noqueue.notification.service.NotificationDispatcher;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class QueueEventConsumer {

    private final NotificationDispatcher dispatcher;
    private final ObjectMapper objectMapper;

    // -------------------------------------------------------------------------
    // queue.joined
    // Expected payload: { userId, customerName, customerPhone, queueId, tokenNumber }
    // -------------------------------------------------------------------------
    @KafkaListener(topics = "queue.joined", groupId = "${spring.kafka.consumer.group-id}")
    public void handleQueueJoined(String message) {
        try {
            JsonNode payload = objectMapper.readTree(message);

            String customerName  = getText(payload, "customerName", "Customer");
            String customerPhone = getText(payload, "customerPhone", "");
            String tokenNumber   = getText(payload, "tokenNumber", "?");
            String queueId       = getText(payload, "queueId", "");

            String subject = "Queue Joined - Token #" + tokenNumber;
            String body = String.format(
                    "Hi %s,\n\nYou have successfully joined the queue.\n" +
                    "Your token number is: #%s\nQueue ID: %s\n\n" +
                    "We will notify you when your turn is near.\n\nThank you,\nNoQueue",
                    customerName, tokenNumber, queueId);

            // Email (if email present in payload)
            String email = getText(payload, "customerEmail", "");
            if (!email.isBlank()) {
                dispatcher.sendEmail(email, subject, body, "QUEUE_JOINED");
            }

            // SMS
            if (!customerPhone.isBlank()) {
                String smsBody = String.format("Hi %s! Your token #%s has been issued. We'll notify you when it's your turn. - NoQueue", customerName, tokenNumber);
                dispatcher.sendSms(customerPhone, smsBody, "QUEUE_JOINED");
            }

            // Push (if FCM token present)
            String fcmToken = getText(payload, "fcmToken", "");
            if (!fcmToken.isBlank()) {
                dispatcher.sendPush(fcmToken, subject,
                        "Your token #" + tokenNumber + " is confirmed.", "QUEUE_JOINED");
            }

        } catch (Exception e) {
            log.error("Error processing queue.joined event | message={} | error={}", message, e.getMessage(), e);
        }
    }

    // -------------------------------------------------------------------------
    // queue.customer.called
    // Expected payload: { userId, customerName, customerPhone, queueId, tokenNumber }
    // -------------------------------------------------------------------------
    @KafkaListener(topics = "queue.customer.called", groupId = "${spring.kafka.consumer.group-id}")
    public void handleCustomerCalled(String message) {
        try {
            JsonNode payload = objectMapper.readTree(message);

            String customerName  = getText(payload, "customerName", "Customer");
            String customerPhone = getText(payload, "customerPhone", "");
            String tokenNumber   = getText(payload, "tokenNumber", "?");
            String queueId       = getText(payload, "queueId", "");

            String subject = "Your Turn! Token #" + tokenNumber + " is being called";
            String body = String.format(
                    "Hi %s,\n\nToken #%s is now being called!\n" +
                    "Queue ID: %s\n\nPlease proceed to the counter now.\n\nThank you,\nNoQueue",
                    customerName, tokenNumber, queueId);

            // Email
            String email = getText(payload, "customerEmail", "");
            if (!email.isBlank()) {
                dispatcher.sendEmail(email, subject, body, "TOKEN_CALLED");
            }

            // SMS
            if (!customerPhone.isBlank()) {
                String smsBody = String.format("Hi %s! Token #%s is now being called. Please proceed to the counter. - NoQueue", customerName, tokenNumber);
                dispatcher.sendSms(customerPhone, smsBody, "TOKEN_CALLED");
            }

            // Push
            String fcmToken = getText(payload, "fcmToken", "");
            if (!fcmToken.isBlank()) {
                dispatcher.sendPush(fcmToken, subject,
                        "Token #" + tokenNumber + " — please proceed to the counter now!", "TOKEN_CALLED");
            }

        } catch (Exception e) {
            log.error("Error processing queue.customer.called event | message={} | error={}", message, e.getMessage(), e);
        }
    }

    // -------------------------------------------------------------------------
    // user.registered
    // Expected payload: { userId, email, firstName }
    // -------------------------------------------------------------------------
    @KafkaListener(topics = "user.registered", groupId = "${spring.kafka.consumer.group-id}")
    public void handleUserRegistered(String message) {
        try {
            JsonNode payload = objectMapper.readTree(message);

            String email     = getText(payload, "email", "");
            String firstName = getText(payload, "firstName", "there");

            if (email.isBlank()) {
                log.warn("user.registered event missing email field, skipping | message={}", message);
                return;
            }

            String subject = "Welcome to NoQueue, " + firstName + "!";
            String body = String.format(
                    "Hi %s,\n\nWelcome to NoQueue — the smarter way to manage queues!\n\n" +
                    "Your account has been created successfully.\n" +
                    "Start exploring NoQueue today and skip the wait.\n\n" +
                    "If you have any questions, feel free to reach out to our support team.\n\n" +
                    "Best regards,\nThe NoQueue Team",
                    firstName);

            dispatcher.sendEmail(email, subject, body, "WELCOME");

        } catch (Exception e) {
            log.error("Error processing user.registered event | message={} | error={}", message, e.getMessage(), e);
        }
    }

    // -------------------------------------------------------------------------
    // Helper
    // -------------------------------------------------------------------------
    private String getText(JsonNode node, String field, String defaultValue) {
        JsonNode value = node.get(field);
        return (value != null && !value.isNull()) ? value.asText() : defaultValue;
    }
}
