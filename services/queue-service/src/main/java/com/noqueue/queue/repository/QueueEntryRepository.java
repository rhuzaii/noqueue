package com.noqueue.queue.repository;

import com.noqueue.queue.domain.EntryStatus;
import com.noqueue.queue.domain.QueueEntry;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface QueueEntryRepository extends JpaRepository<QueueEntry, UUID> {

    long countByQueueIdAndStatus(UUID queueId, EntryStatus status);

    boolean existsByQueueIdAndUserIdAndStatusIn(UUID queueId, UUID userId, List<EntryStatus> statuses);

    @Query("SELECT e FROM QueueEntry e WHERE e.queueId = :queueId AND e.status = 'WAITING' ORDER BY e.tokenNumber ASC")
    List<QueueEntry> findWaitingByQueueIdOrdered(@Param("queueId") UUID queueId);

    @Query("SELECT e FROM QueueEntry e WHERE e.queueId = :queueId AND e.status = 'WAITING' ORDER BY e.tokenNumber ASC LIMIT 1")
    Optional<QueueEntry> findNextWaiting(@Param("queueId") UUID queueId);

    @Query("SELECT e FROM QueueEntry e WHERE e.userId = :userId AND e.status IN ('WAITING', 'CALLED', 'SERVING')")
    List<QueueEntry> findActiveEntriesForUser(@Param("userId") UUID userId);
}
