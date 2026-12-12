package com.beanpoints.dto;

import com.beanpoints.entity.StaffRole;
import jakarta.validation.constraints.NotNull;

public record UpdateStaffRoleRequest(

        @NotNull(message = "Role is required")
        StaffRole role
) {
}