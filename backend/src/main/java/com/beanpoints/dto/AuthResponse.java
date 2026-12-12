package com.beanpoints.dto;

public record AuthResponse(
        String accessToken,
        String tokenType,
        long expiresInSeconds,
        StaffProfileResponse user
) {
}