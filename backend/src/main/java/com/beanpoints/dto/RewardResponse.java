package com.beanpoints.dto;

import java.time.LocalDateTime;

public record RewardResponse(
        Long id,
        String name,
        String description,
        long pointsCost,
        String imageUrl,
        boolean active,
        LocalDateTime createdAt
) {
}