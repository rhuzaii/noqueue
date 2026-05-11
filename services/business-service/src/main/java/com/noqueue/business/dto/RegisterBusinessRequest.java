package com.noqueue.business.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class RegisterBusinessRequest {
    @NotBlank private String name;
    @NotBlank private String category;
    private String description;
    private String email;
    private String phone;
    private String website;
}
