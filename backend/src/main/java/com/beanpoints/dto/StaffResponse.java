package com.beanpoints.dto;

import java.time.LocalDateTime;

public record StaffResponse(
        Long id,
        String fullName,
        String email,
        String role,
        boolean active,
        boolean mustChangePassword,
        LocalDateTime lastLoginAt,
        LocalDateTime createdAt
) {
}