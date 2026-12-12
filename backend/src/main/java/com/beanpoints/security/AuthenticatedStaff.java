package com.beanpoints.security;

import com.beanpoints.entity.StaffRole;

public record AuthenticatedStaff(
        Long id,
        String fullName,
        String email,
        StaffRole role,
        boolean mustChangePassword
) {
}