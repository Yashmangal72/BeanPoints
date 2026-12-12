package com.beanpoints.dto;

import java.time.LocalDateTime;

public record MemberRedemptionResponse(
        Long id,
        Long rewardId,
        String rewardName,
        long pointsSpent,
        LocalDateTime createdAt
) {
}