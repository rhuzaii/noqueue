package com.noqueue.queue.controller;

import com.noqueue.queue.dto.*;
import com.noqueue.queue.service.QueueService;
import com.noqueue.shared.dto.ApiResponse;
import com.noqueue.shared.exception.ForbiddenException;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/queue")
@RequiredArgsConstructor
public class QueueController {

    private final QueueService queueService;

    @PostMapping
    public ResponseEntity<ApiResponse<QueueResponse>> createQueue(
            @Valid @RequestBody CreateQueueRequest request,
            @RequestHeader("X-User-Id") UUID userId,
            @RequestHeader("X-User-Role") String role) {
        requireStaff(role);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(queueService.createQueue(userId, request)));
    }

    @GetMapping("/business/{businessId}")
    public ResponseEntity<ApiResponse<List<QueueResponse>>> getByBusiness(@PathVariable UUID businessId) {
        return ResponseEntity.ok(ApiResponse.ok(queueService.getQueuesByBusiness(businessId)));
    }

    @GetMapping("/status/{queueId}")
    public ResponseEntity<ApiResponse<QueueResponse>> getStatus(@PathVariable UUID queueId) {
        return ResponseEntity.ok(ApiResponse.ok(queueService.getQueueStatus(queueId)));
    }

    @PostMapping("/join")
    public ResponseEntity<ApiResponse<QueueEntryResponse>> join(
            @Valid @RequestBody JoinQueueRequest request,
            @RequestHeader(value = "X-User-Id", required = false) UUID userId) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(queueService.joinQueue(userId, request)));
    }

    @PostMapping("/leave/{queueId}")
    public ResponseEntity<ApiResponse<Void>> leave(
            @PathVariable UUID queueId,
            @RequestHeader("X-User-Id") UUID userId) {
        queueService.leaveQueue(userId, queueId);
        return ResponseEntity.ok(ApiResponse.ok("Left queue", null));
    }

    @GetMapping("/my-queues")
    public ResponseEntity<ApiResponse<List<QueueEntryResponse>>> myQueues(
            @RequestHeader("X-User-Id") UUID userId) {
        return ResponseEntity.ok(ApiResponse.ok(queueService.getMyQueues(userId)));
    }

    @GetMapping("/entry/{entryId}")
    public ResponseEntity<ApiResponse<QueueEntryResponse>> getEntry(@PathVariable UUID entryId) {
        return ResponseEntity.ok(ApiResponse.ok(queueService.getEntry(entryId)));
    }

    @PostMapping("/callNext/{queueId}")
    public ResponseEntity<ApiResponse<QueueEntryResponse>> callNext(
            @PathVariable UUID queueId,
            @RequestHeader("X-User-Id") UUID userId,
            @RequestHeader("X-User-Role") String role) {
        requireStaff(role);
        return ResponseEntity.ok(ApiResponse.ok(queueService.callNext(userId, queueId)));
    }

    @PostMapping("/skip/{entryId}")
    public ResponseEntity<ApiResponse<QueueEntryResponse>> skip(
            @PathVariable UUID entryId,
            @RequestHeader("X-User-Id") UUID userId,
            @RequestHeader("X-User-Role") String role) {
        requireStaff(role);
        return ResponseEntity.ok(ApiResponse.ok(queueService.skipEntry(userId, entryId)));
    }

    @PostMapping("/complete/{entryId}")
    public ResponseEntity<ApiResponse<QueueEntryResponse>> complete(
            @PathVariable UUID entryId,
            @RequestHeader("X-User-Id") UUID userId,
            @RequestHeader("X-User-Role") String role) {
        requireStaff(role);
        return ResponseEntity.ok(ApiResponse.ok(queueService.completeEntry(userId, entryId)));
    }

    @PostMapping("/walkin")
    public ResponseEntity<ApiResponse<QueueEntryResponse>> walkIn(
            @Valid @RequestBody WalkInRequest request,
            @RequestHeader("X-User-Id") UUID userId,
            @RequestHeader("X-User-Role") String role) {
        requireStaff(role);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(queueService.addWalkIn(userId, request)));
    }

    @GetMapping("/waiting-list/{queueId}")
    public ResponseEntity<ApiResponse<List<QueueEntryResponse>>> waitingList(
            @PathVariable UUID queueId,
            @RequestHeader("X-User-Role") String role) {
        requireStaff(role);
        return ResponseEntity.ok(ApiResponse.ok(queueService.getWaitingList(queueId)));
    }

    @PutMapping("/pause/{queueId}")
    public ResponseEntity<ApiResponse<QueueResponse>> pause(
            @PathVariable UUID queueId,
            @RequestHeader("X-User-Id") UUID userId,
            @RequestHeader("X-User-Role") String role) {
        requireStaff(role);
        return ResponseEntity.ok(ApiResponse.ok(queueService.pauseQueue(userId, queueId)));
    }

    @PutMapping("/resume/{queueId}")
    public ResponseEntity<ApiResponse<QueueResponse>> resume(
            @PathVariable UUID queueId,
            @RequestHeader("X-User-Id") UUID userId,
            @RequestHeader("X-User-Role") String role) {
        requireStaff(role);
        return ResponseEntity.ok(ApiResponse.ok(queueService.resumeQueue(userId, queueId)));
    }

    @PutMapping("/close/{queueId}")
    public ResponseEntity<ApiResponse<QueueResponse>> close(
            @PathVariable UUID queueId,
            @RequestHeader("X-User-Id") UUID userId,
            @RequestHeader("X-User-Role") String role) {
        requireStaff(role);
        return ResponseEntity.ok(ApiResponse.ok(queueService.closeQueue(userId, queueId)));
    }

    private void requireStaff(String role) {
        if (!"STAFF".equals(role) && !"BUSINESS_OWNER".equals(role) && !"ADMIN".equals(role)) {
            throw new ForbiddenException("Requires STAFF, BUSINESS_OWNER, or ADMIN role");
        }
    }
}
