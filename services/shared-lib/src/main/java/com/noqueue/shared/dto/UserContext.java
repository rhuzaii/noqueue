package com.noqueue.shared.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class UserContext {
    private UUID userId;
    private String role;

    public boolean hasRole(String... roles) {
        for (String r : roles) {
            if (r.equalsIgnoreCase(role)) return true;
        }
        return false;
    }

    public boolean isAdminOrOwner() {
        return hasRole("ADMIN", "BUSINESS_OWNER");
    }

    public boolean isStaffOrAbove() {
        return hasRole("ADMIN", "BUSINESS_OWNER", "STAFF");
    }
}
