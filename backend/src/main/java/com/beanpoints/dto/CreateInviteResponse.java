package com.beanpoints.dto;

import java.time.LocalDateTime;

public record CreateInviteResponse(
        Long id,
        String code,
        String role,
        LocalDateTime expiresAt
) {
}