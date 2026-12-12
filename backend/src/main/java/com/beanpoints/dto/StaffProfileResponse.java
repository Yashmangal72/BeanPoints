package com.beanpoints.dto;

public record StaffProfileResponse(
        Long id,
        String fullName,
        String email,
        String role,
        boolean mustChangePassword
) {
}