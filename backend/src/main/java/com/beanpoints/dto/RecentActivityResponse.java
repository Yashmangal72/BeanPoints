package com.beanpoints.dto;

import java.time.LocalDateTime;

public record RecentActivityResponse(
        Long id,
        Long memberId,
        String memberName,
        String type,
        long pointsDelta,
        String description,
        LocalDateTime createdAt
) {
}