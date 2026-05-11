package com.noqueue.queue.repository;

import com.noqueue.queue.domain.Queue;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface QueueRepository extends JpaRepository<Queue, UUID> {
    List<Queue> findByBusinessId(UUID businessId);
}
