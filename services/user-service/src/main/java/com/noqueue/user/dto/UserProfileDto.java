package com.noqueue.user.dto;

import lombok.Builder;
import lombok.Data;

import java.time.Instant;
import java.util.UUID;

@Data
@Builder
public class UserProfileDto {
    private UUID id;
    private String email;
    private String firstName;
    private String lastName;
    private String phoneNumber;
    private String profilePictureUrl;
    private String role;
    private String status;
    private boolean emailVerified;
    private boolean phoneVerified;
    private Instant createdAt;
    private Instant lastLoginAt;
}
