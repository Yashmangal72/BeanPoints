package com.beanpoints.dto;

import java.time.LocalDateTime;

public record RedemptionResponse(
        Long id,
        Long memberId,
        String memberName,
        Long rewardId,
        String rewardName,
        long pointsSpent,
        long pointsBalance,
        LocalDateTime createdAt
) {
}