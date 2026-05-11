package com.noqueue.business.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;
import java.util.UUID;

@Data
public class AddLocationRequest {
    @NotNull private UUID businessId;
    private String address;
    private String city;
    private String state;
    private String country;
    private String zipCode;
    private String phone;
    private BigDecimal latitude;
    private BigDecimal longitude;
}
