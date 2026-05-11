package com.noqueue.notification.service;

import com.noqueue.notification.domain.Notification;
import com.noqueue.notification.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import java.time.Instant;

@Slf4j
@Service
@RequiredArgsConstructor
public class NotificationDispatcher {

    private final NotificationRepository notificationRepository;
    private final JavaMailSender javaMailSender;

    @Value("${mail.from:noreply@noqueue.app}")
    private String mailFrom;

    // -------------------------------------------------------------------------
    // EMAIL
    // -------------------------------------------------------------------------

    public void sendEmail(String to, String subject, String body, String type) {
        Notification notification = Notification.builder()
                .channel("EMAIL")
                .recipient(to)
                .subject(subject)
                .body(body)
                .type(type)
                .status("PENDING")
                .build();
        notification = notificationRepository.save(notification);

        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(mailFrom);
            message.setTo(to);
            message.setSubject(subject);
            message.setText(body);
            javaMailSender.send(message);

            notification.setStatus("SENT");
            notification.setSentAt(Instant.now());
            log.info("Email sent to {} | type={}", to, type);
        } catch (Exception e) {
            notification.setStatus("FAILED");
            notification.setErrorMessage(e.getMessage());
            notification.setRetryCount(notification.getRetryCount() + 1);
            log.error("Failed to send email to {} | type={} | error={}", to, type, e.getMessage());
        } finally {
            notificationRepository.save(notification);
        }
    }

    // -------------------------------------------------------------------------
    // SMS  (stub — no real provider wired)
    // -------------------------------------------------------------------------

    public void sendSms(String phone, String message, String type) {
        Notification notification = Notification.builder()
                .channel("SMS")
                .recipient(phone)
                .body(message)
                .type(type)
                .status("PENDING")
                .build();
        notification = notificationRepository.save(notification);

        try {
            // Stub: log only; wire a real SMS provider (Twilio, etc.) here when ready
            log.info("[SMS-STUB] To={} | type={} | message={}", phone, type, message);

            notification.setStatus("SENT");
            notification.setSentAt(Instant.now());
        } catch (Exception e) {
            notification.setStatus("FAILED");
            notification.setErrorMessage(e.getMessage());
            notification.setRetryCount(notification.getRetryCount() + 1);
            log.error("Failed to send SMS to {} | type={} | error={}", phone, type, e.getMessage());
        } finally {
            notificationRepository.save(notification);
        }
    }

    // -------------------------------------------------------------------------
    // PUSH  (stub — no FCM wired)
    // -------------------------------------------------------------------------

    public void sendPush(String fcmToken, String title, String body, String type) {
        Notification notification = Notification.builder()
                .channel("PUSH")
                .recipient(fcmToken)
                .subject(title)
                .body(body)
                .type(type)
                .status("PENDING")
                .build();
        notification = notificationRepository.save(notification);

        try {
            // Stub: log only; wire Firebase Admin SDK here when ready
            log.info("[PUSH-STUB] token={} | type={} | title={}", fcmToken, type, title);

            notification.setStatus("SENT");
            notification.setSentAt(Instant.now());
        } catch (Exception e) {
            notification.setStatus("FAILED");
            notification.setErrorMessage(e.getMessage());
            notification.setRetryCount(notification.getRetryCount() + 1);
            log.error("Failed to send push to token={} | type={} | error={}", fcmToken, type, e.getMessage());
        } finally {
            notificationRepository.save(notification);
        }
    }
}
