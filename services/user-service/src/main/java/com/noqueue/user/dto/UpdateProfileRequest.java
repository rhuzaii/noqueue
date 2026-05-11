package com.noqueue.user.dto;

import lombok.Data;

@Data
public class UpdateProfileRequest {
    private String firstName;
    private String lastName;
    private String phoneNumber;
    private String profilePictureUrl;
    private String fcmToken;
}
