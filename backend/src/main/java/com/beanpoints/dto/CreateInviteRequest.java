package com.beanpoints.dto;

import com.beanpoints.entity.StaffRole;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record CreateInviteRequest(

        @NotNull(message = "Role is required")
        StaffRole role,

        @Min(value = 1, message = "Expiry must be at least 1 day")
        @Max(value = 30, message = "Expiry must not exceed 30 days")
        Integer expiresInDays
) {
}