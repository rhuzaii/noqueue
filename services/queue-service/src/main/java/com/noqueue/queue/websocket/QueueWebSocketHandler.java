package com.noqueue.queue.websocket;

import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.io.IOException;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArraySet;

@Slf4j
@Component
@RequiredArgsConstructor
public class QueueWebSocketHandler extends TextWebSocketHandler {

    // queueId -> set of sessions watching that queue
    private final Map<UUID, Set<WebSocketSession>> queueSubscriptions = new ConcurrentHashMap<>();
    // userId -> session (for personal notifications)
    private final Map<UUID, WebSocketSession> userSessions = new ConcurrentHashMap<>();

    private final ObjectMapper objectMapper;

    @Override
    public void afterConnectionEstablished(WebSocketSession session) {
        log.debug("WS connected: {}", session.getId());
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) throws IOException {
        try {
            @SuppressWarnings("unchecked")
            Map<String, Object> payload = objectMapper.readValue(message.getPayload(), Map.class);
            String type = (String) payload.get("type");

            if ("SUBSCRIBE_QUEUE".equals(type)) {
                UUID queueId = UUID.fromString((String) payload.get("queueId"));
                queueSubscriptions.computeIfAbsent(queueId, k -> new CopyOnWriteArraySet<>()).add(session);
                session.getAttributes().put("queueId", queueId);
                log.debug("Session {} subscribed to queue {}", session.getId(), queueId);
            } else if ("REGISTER_USER".equals(type)) {
                UUID userId = UUID.fromString((String) payload.get("userId"));
                userSessions.put(userId, session);
                session.getAttributes().put("userId", userId);
            }
        } catch (Exception e) {
            log.warn("Error handling WS message: {}", e.getMessage());
        }
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        // Remove from queue subscriptions
        Object queueId = session.getAttributes().get("queueId");
        if (queueId instanceof UUID) {
            Set<WebSocketSession> sessions = queueSubscriptions.get(queueId);
            if (sessions != null) sessions.remove(session);
        }
        // Remove from user sessions
        Object userId = session.getAttributes().get("userId");
        if (userId instanceof UUID) {
            userSessions.remove(userId);
        }
        log.debug("WS disconnected: {}", session.getId());
    }

    public void broadcastQueueUpdate(UUID queueId, Object payload) {
        Set<WebSocketSession> sessions = queueSubscriptions.getOrDefault(queueId, Set.of());
        sendToSessions(sessions, payload);
    }

    public void sendToUser(UUID userId, Object payload) {
        WebSocketSession session = userSessions.get(userId);
        if (session != null && session.isOpen()) {
            trySend(session, payload);
        }
    }

    private void sendToSessions(Set<WebSocketSession> sessions, Object payload) {
        sessions.removeIf(s -> !s.isOpen());
        sessions.forEach(s -> trySend(s, payload));
    }

    private void trySend(WebSocketSession session, Object payload) {
        try {
            String json = objectMapper.writeValueAsString(payload);
            synchronized (session) {
                session.sendMessage(new TextMessage(json));
            }
        } catch (IOException e) {
            log.warn("Failed to send WS message to {}: {}", session.getId(), e.getMessage());
        }
    }
}
