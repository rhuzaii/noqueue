package com.noqueue.queue.service;

import com.noqueue.queue.dto.*;

import java.util.List;
import java.util.UUID;

public interface QueueService {
    QueueResponse createQueue(UUID staffId, CreateQueueRequest request);
    List<QueueResponse> getQueuesByBusiness(UUID businessId);
    QueueResponse getQueueStatus(UUID queueId);
    QueueEntryResponse joinQueue(UUID userId, JoinQueueRequest request);
    QueueEntryResponse addWalkIn(UUID staffId, WalkInRequest request);
    void leaveQueue(UUID userId, UUID queueId);
    List<QueueEntryResponse> getMyQueues(UUID userId);
    QueueEntryResponse getEntry(UUID entryId);
    QueueEntryResponse callNext(UUID staffId, UUID queueId);
    QueueEntryResponse skipEntry(UUID staffId, UUID entryId);
    QueueEntryResponse completeEntry(UUID staffId, UUID entryId);
    List<QueueEntryResponse> getWaitingList(UUID queueId);
    QueueResponse pauseQueue(UUID staffId, UUID queueId);
    QueueResponse resumeQueue(UUID staffId, UUID queueId);
    QueueResponse closeQueue(UUID staffId, UUID queueId);
}
