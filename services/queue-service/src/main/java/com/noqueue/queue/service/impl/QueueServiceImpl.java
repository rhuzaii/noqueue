package com.noqueue.queue.service.impl;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.noqueue.queue.domain.EntryStatus;
import com.noqueue.queue.domain.EntryType;
import com.noqueue.queue.domain.Queue;
import com.noqueue.queue.domain.QueueEntry;
import com.noqueue.queue.domain.QueueStatus;
import com.noqueue.queue.dto.*;
import com.noqueue.queue.repository.QueueEntryRepository;
import com.noqueue.queue.repository.QueueRepository;
import com.noqueue.queue.service.QueueService;
import com.noqueue.queue.websocket.QueueWebSocketHandler;
import com.noqueue.shared.exception.BadRequestException;
import com.noqueue.shared.exception.NotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class QueueServiceImpl implements QueueService {

    private static final String TOKEN_KEY_PREFIX = "queue:token:";

    private final QueueRepository queueRepository;
    private final QueueEntryRepository entryRepository;
    private final StringRedisTemplate redisTemplate;
    private final KafkaTemplate<String, String> kafkaTemplate;
    private final QueueWebSocketHandler webSocketHandler;
    private final ObjectMapper objectMapper;

    @Override
    @Transactional
    public QueueResponse createQueue(UUID staffId, CreateQueueRequest request) {
        Queue queue = Queue.builder()
                .businessId(request.getBusinessId())
                .locationId(request.getLocationId())
                .serviceId(request.getServiceId())
                .name(request.getName())
                .maxCapacity(request.getMaxCapacity() != null ? request.getMaxCapacity() : 500)
                .avgServiceTimeMinutes(request.getAvgServiceTimeMinutes() != null ? request.getAvgServiceTimeMinutes() : 10)
                .activeStaffCount(request.getActiveStaffCount() != null ? request.getActiveStaffCount() : 1)
                .build();

        queue = queueRepository.save(queue);

        // Initialize Redis token counter
        String tokenKey = TOKEN_KEY_PREFIX + queue.getId();
        redisTemplate.opsForValue().setIfAbsent(tokenKey, "0", Duration.ofHours(24));

        return toQueueResponse(queue, 0L);
    }

    @Override
    public List<QueueResponse> getQueuesByBusiness(UUID businessId) {
        return queueRepository.findByBusinessId(businessId).stream()
                .map(q -> toQueueResponse(q, entryRepository.countByQueueIdAndStatus(q.getId(), EntryStatus.WAITING)))
                .collect(Collectors.toList());
    }

    @Override
    public QueueResponse getQueueStatus(UUID queueId) {
        Queue queue = findQueue(queueId);
        long waiting = entryRepository.countByQueueIdAndStatus(queueId, EntryStatus.WAITING);
        return toQueueResponse(queue, waiting);
    }

    @Override
    @Transactional
    public QueueEntryResponse joinQueue(UUID userId, JoinQueueRequest request) {
        Queue queue = findQueue(request.getQueueId());
        validateQueueOpen(queue);

        long waitingCount = entryRepository.countByQueueIdAndStatus(request.getQueueId(), EntryStatus.WAITING);
        if (waitingCount >= queue.getMaxCapacity()) {
            throw new BadRequestException("Queue is at maximum capacity", "QUEUE_FULL");
        }

        if (userId != null && entryRepository.existsByQueueIdAndUserIdAndStatusIn(
                request.getQueueId(), userId, List.of(EntryStatus.WAITING, EntryStatus.CALLED, EntryStatus.SERVING))) {
            throw new BadRequestException("You are already in this queue", "DUPLICATE_ENTRY");
        }

        int tokenNumber = generateToken(request.getQueueId(), queue);
        int position = (int) waitingCount + 1;
        int estimatedWait = calculateWait(position, queue);

        QueueEntry entry = QueueEntry.builder()
                .queueId(request.getQueueId())
                .userId(userId)
                .customerName(request.getCustomerName())
                .customerPhone(request.getCustomerPhone())
                .tokenNumber(tokenNumber)
                .position(position)
                .estimatedWaitMinutes(estimatedWait)
                .entryType(EntryType.REMOTE)
                .build();

        entry = entryRepository.save(entry);
        queue.setNextToken(tokenNumber);
        queueRepository.save(queue);

        publishEvent("queue.joined", queue.getId(), entry);
        broadcastQueueUpdate(queue);

        return toEntryResponse(entry);
    }

    @Override
    @Transactional
    public QueueEntryResponse addWalkIn(UUID staffId, WalkInRequest request) {
        Queue queue = findQueue(request.getQueueId());
        validateQueueOpen(queue);

        long waitingCount = entryRepository.countByQueueIdAndStatus(request.getQueueId(), EntryStatus.WAITING);
        int tokenNumber = generateToken(request.getQueueId(), queue);
        int position = (int) waitingCount + 1;
        int estimatedWait = calculateWait(position, queue);

        QueueEntry entry = QueueEntry.builder()
                .queueId(request.getQueueId())
                .customerName(request.getCustomerName())
                .customerPhone(request.getCustomerPhone())
                .tokenNumber(tokenNumber)
                .position(position)
                .estimatedWaitMinutes(estimatedWait)
                .entryType(EntryType.WALK_IN)
                .build();

        entry = entryRepository.save(entry);
        queue.setNextToken(tokenNumber);
        queueRepository.save(queue);

        publishEvent("queue.joined", queue.getId(), entry);
        broadcastQueueUpdate(queue);

        return toEntryResponse(entry);
    }

    @Override
    @Transactional
    public void leaveQueue(UUID userId, UUID queueId) {
        List<QueueEntry> active = entryRepository.findWaitingByQueueIdOrdered(queueId)
                .stream()
                .filter(e -> userId.equals(e.getUserId()))
                .collect(Collectors.toList());

        if (active.isEmpty()) {
            throw new NotFoundException("No active queue entry found");
        }

        QueueEntry entry = active.get(0);
        entry.setStatus(EntryStatus.LEFT);
        entryRepository.save(entry);

        publishEvent("queue.left", queueId, entry);
        broadcastQueueUpdate(findQueue(queueId));
    }

    @Override
    public List<QueueEntryResponse> getMyQueues(UUID userId) {
        return entryRepository.findActiveEntriesForUser(userId)
                .stream()
                .map(this::toEntryResponse)
                .collect(Collectors.toList());
    }

    @Override
    public QueueEntryResponse getEntry(UUID entryId) {
        return toEntryResponse(findEntry(entryId));
    }

    @Override
    @Transactional
    public QueueEntryResponse callNext(UUID staffId, UUID queueId) {
        Queue queue = findQueue(queueId);
        QueueEntry entry = entryRepository.findNextWaiting(queueId)
                .orElseThrow(() -> new BadRequestException("No waiting customers in queue", "QUEUE_EMPTY"));

        entry.setStatus(EntryStatus.CALLED);
        entry.setCalledAt(Instant.now());
        entry = entryRepository.save(entry);

        queue.setCurrentToken(entry.getTokenNumber());
        queueRepository.save(queue);

        recalculatePositions(queueId, queue);

        publishEvent("queue.customer.called", queueId, entry);
        broadcastQueueUpdate(queue);

        if (entry.getUserId() != null) {
            webSocketHandler.sendToUser(entry.getUserId(), Map.of(
                    "type", "TOKEN_CALLED",
                    "tokenNumber", entry.getTokenNumber(),
                    "queueId", queueId.toString()
            ));
        }

        return toEntryResponse(entry);
    }

    @Override
    @Transactional
    public QueueEntryResponse skipEntry(UUID staffId, UUID entryId) {
        QueueEntry entry = findEntry(entryId);
        entry.setStatus(EntryStatus.SKIPPED);
        entry = entryRepository.save(entry);
        publishEvent("queue.entry.skipped", entry.getQueueId(), entry);
        broadcastQueueUpdate(findQueue(entry.getQueueId()));
        return toEntryResponse(entry);
    }

    @Override
    @Transactional
    public QueueEntryResponse completeEntry(UUID staffId, UUID entryId) {
        QueueEntry entry = findEntry(entryId);
        if (entry.getStatus() != EntryStatus.CALLED && entry.getStatus() != EntryStatus.SERVING) {
            throw new BadRequestException("Entry is not in CALLED or SERVING state", "INVALID_STATE");
        }

        Instant now = Instant.now();
        entry.setStatus(EntryStatus.COMPLETED);
        entry.setCompletedAt(now);

        if (entry.getCalledAt() != null) {
            entry.setActualServiceMinutes((int) Duration.between(entry.getCalledAt(), now).toMinutes());
        }
        if (entry.getJoinedAt() != null && entry.getCalledAt() != null) {
            entry.setActualWaitMinutes((int) Duration.between(entry.getJoinedAt(), entry.getCalledAt()).toMinutes());
        }

        entry = entryRepository.save(entry);
        publishEvent("queue.entry.completed", entry.getQueueId(), entry);
        broadcastQueueUpdate(findQueue(entry.getQueueId()));
        return toEntryResponse(entry);
    }

    @Override
    public List<QueueEntryResponse> getWaitingList(UUID queueId) {
        return entryRepository.findWaitingByQueueIdOrdered(queueId)
                .stream()
                .map(this::toEntryResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public QueueResponse pauseQueue(UUID staffId, UUID queueId) {
        Queue queue = findQueue(queueId);
        queue.setStatus(QueueStatus.PAUSED);
        queue = queueRepository.save(queue);
        broadcastQueueUpdate(queue);
        return toQueueResponse(queue, entryRepository.countByQueueIdAndStatus(queueId, EntryStatus.WAITING));
    }

    @Override
    @Transactional
    public QueueResponse resumeQueue(UUID staffId, UUID queueId) {
        Queue queue = findQueue(queueId);
        queue.setStatus(QueueStatus.OPEN);
        queue = queueRepository.save(queue);
        broadcastQueueUpdate(queue);
        return toQueueResponse(queue, entryRepository.countByQueueIdAndStatus(queueId, EntryStatus.WAITING));
    }

    @Override
    @Transactional
    public QueueResponse closeQueue(UUID staffId, UUID queueId) {
        Queue queue = findQueue(queueId);
        queue.setStatus(QueueStatus.CLOSED);
        queue = queueRepository.save(queue);
        broadcastQueueUpdate(queue);
        return toQueueResponse(queue, entryRepository.countByQueueIdAndStatus(queueId, EntryStatus.WAITING));
    }

    // ── helpers ──────────────────────────────────────────────────────────────

    private Queue findQueue(UUID queueId) {
        return queueRepository.findById(queueId)
                .orElseThrow(() -> new NotFoundException("Queue not found: " + queueId));
    }

    private QueueEntry findEntry(UUID entryId) {
        return entryRepository.findById(entryId)
                .orElseThrow(() -> new NotFoundException("Queue entry not found: " + entryId));
    }

    private void validateQueueOpen(Queue queue) {
        if (queue.getStatus() != QueueStatus.OPEN) {
            throw new BadRequestException("Queue is not accepting entries (status: " + queue.getStatus() + ")", "QUEUE_NOT_OPEN");
        }
    }

    private int generateToken(UUID queueId, Queue queue) {
        String key = TOKEN_KEY_PREFIX + queueId;
        Long token = redisTemplate.opsForValue().increment(key);
        if (token == null) {
            return (queue.getNextToken() != null ? queue.getNextToken() : 0) + 1;
        }
        return token.intValue();
    }

    private int calculateWait(int position, Queue queue) {
        int staff = queue.getActiveStaffCount() != null ? queue.getActiveStaffCount() : 1;
        int avgTime = queue.getAvgServiceTimeMinutes() != null ? queue.getAvgServiceTimeMinutes() : 10;
        return (int) Math.ceil((double) position / staff) * avgTime;
    }

    private void recalculatePositions(UUID queueId, Queue queue) {
        List<QueueEntry> waiting = entryRepository.findWaitingByQueueIdOrdered(queueId);
        for (int i = 0; i < waiting.size(); i++) {
            QueueEntry e = waiting.get(i);
            e.setPosition(i + 1);
            e.setEstimatedWaitMinutes(calculateWait(i + 1, queue));
        }
        entryRepository.saveAll(waiting);
    }

    private void broadcastQueueUpdate(Queue queue) {
        try {
            long waiting = entryRepository.countByQueueIdAndStatus(queue.getId(), EntryStatus.WAITING);
            Map<String, Object> update = new HashMap<>();
            update.put("type", "QUEUE_STATE_UPDATE");
            update.put("queueId", queue.getId().toString());
            update.put("status", queue.getStatus().name());
            update.put("currentToken", queue.getCurrentToken());
            update.put("nextToken", queue.getNextToken());
            update.put("waitingCount", waiting);
            webSocketHandler.broadcastQueueUpdate(queue.getId(), update);
        } catch (Exception e) {
            log.warn("Failed to broadcast queue update: {}", e.getMessage());
        }
    }

    private void publishEvent(String topic, UUID queueId, QueueEntry entry) {
        try {
            Map<String, Object> payload = new HashMap<>();
            payload.put("queueId", queueId.toString());
            payload.put("entryId", entry.getId().toString());
            payload.put("tokenNumber", entry.getTokenNumber());
            if (entry.getUserId() != null) payload.put("userId", entry.getUserId().toString());
            if (entry.getCustomerName() != null) payload.put("customerName", entry.getCustomerName());
            if (entry.getCustomerPhone() != null) payload.put("customerPhone", entry.getCustomerPhone());
            payload.put("status", entry.getStatus().name());
            payload.put("entryType", entry.getEntryType().name());
            if (entry.getActualWaitMinutes() != null) payload.put("actualWaitMinutes", entry.getActualWaitMinutes());
            if (entry.getActualServiceMinutes() != null) payload.put("actualServiceMinutes", entry.getActualServiceMinutes());

            // Always include businessId so analytics service can group events by business
            queueRepository.findById(queueId).ifPresent(q -> {
                if (q.getBusinessId() != null) payload.put("businessId", q.getBusinessId().toString());
            });

            String json = objectMapper.writeValueAsString(payload);
            kafkaTemplate.send(topic, queueId.toString(), json);
        } catch (Exception e) {
            log.warn("Failed to publish Kafka event {}: {}", topic, e.getMessage());
        }
    }

    private QueueResponse toQueueResponse(Queue q, long waitingCount) {
        return QueueResponse.builder()
                .id(q.getId())
                .businessId(q.getBusinessId())
                .locationId(q.getLocationId())
                .name(q.getName())
                .status(q.getStatus().name())
                .currentToken(q.getCurrentToken())
                .nextToken(q.getNextToken())
                .maxCapacity(q.getMaxCapacity())
                .avgServiceTimeMinutes(q.getAvgServiceTimeMinutes())
                .activeStaffCount(q.getActiveStaffCount())
                .waitingCount(waitingCount)
                .createdAt(q.getCreatedAt())
                .build();
    }

    private QueueEntryResponse toEntryResponse(QueueEntry e) {
        return QueueEntryResponse.builder()
                .id(e.getId())
                .queueId(e.getQueueId())
                .userId(e.getUserId())
                .customerName(e.getCustomerName())
                .tokenNumber(e.getTokenNumber())
                .status(e.getStatus().name())
                .entryType(e.getEntryType().name())
                .position(e.getPosition())
                .estimatedWaitMinutes(e.getEstimatedWaitMinutes())
                .joinedAt(e.getJoinedAt())
                .calledAt(e.getCalledAt())
                .completedAt(e.getCompletedAt())
                .actualWaitMinutes(e.getActualWaitMinutes())
                .actualServiceMinutes(e.getActualServiceMinutes())
                .build();
    }
}
