package com.noqueue.user.service;

import com.noqueue.user.dto.*;

import java.util.UUID;

public interface UserService {
    AuthResponse register(RegisterRequest request);
    AuthResponse login(LoginRequest request);
    AuthResponse refreshToken(String refreshToken);
    void logout(UUID userId);
    UserProfileDto getProfile(UUID userId);
    UserProfileDto updateProfile(UUID userId, UpdateProfileRequest request);
    UserProfileDto getUserById(UUID userId);
}
