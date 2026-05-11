package com.noqueue.business.controller;

import com.noqueue.business.dto.AddLocationRequest;
import com.noqueue.business.dto.BusinessResponse;
import com.noqueue.business.dto.RegisterBusinessRequest;
import com.noqueue.business.service.BusinessService;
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
@RequestMapping("/api/v1/business")
@RequiredArgsConstructor
public class BusinessController {

    private final BusinessService businessService;

    @PostMapping("/register")
    public ResponseEntity<ApiResponse<BusinessResponse>> register(
            @Valid @RequestBody RegisterBusinessRequest request,
            @RequestHeader("X-User-Id") UUID userId,
            @RequestHeader("X-User-Role") String userRole) {
        requireOwnerOrAdmin(userRole);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(businessService.registerBusiness(userId, request)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<BusinessResponse>> getBusiness(@PathVariable UUID id) {
        return ResponseEntity.ok(ApiResponse.ok(businessService.getBusiness(id)));
    }

    @GetMapping("/my-businesses")
    public ResponseEntity<ApiResponse<List<BusinessResponse>>> getMyBusinesses(
            @RequestHeader("X-User-Id") UUID userId,
            @RequestHeader("X-User-Role") String userRole) {
        requireOwnerOrAdmin(userRole);
        return ResponseEntity.ok(ApiResponse.ok(businessService.getMyBusinesses(userId)));
    }

    @PostMapping("/location")
    public ResponseEntity<ApiResponse<BusinessResponse>> addLocation(
            @Valid @RequestBody AddLocationRequest request,
            @RequestHeader("X-User-Id") UUID userId,
            @RequestHeader("X-User-Role") String userRole) {
        requireOwnerOrAdmin(userRole);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(businessService.addLocation(userId, request)));
    }

    private void requireOwnerOrAdmin(String role) {
        if (!"BUSINESS_OWNER".equals(role) && !"ADMIN".equals(role)) {
            throw new ForbiddenException("Requires BUSINESS_OWNER or ADMIN role");
        }
    }
}
