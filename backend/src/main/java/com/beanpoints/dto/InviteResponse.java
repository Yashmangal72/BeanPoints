package com.beanpoints.dto;

import java.time.LocalDateTime;

public record InviteResponse(
        Long id,
        String role,
        String status,
        LocalDateTime createdAt,
        LocalDateTime expiresAt,
        String createdByName,
        LocalDateTime usedAt,
        String usedByName
) {
}