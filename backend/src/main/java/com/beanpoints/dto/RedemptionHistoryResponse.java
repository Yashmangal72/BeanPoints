package com.beanpoints.dto;

import java.time.LocalDateTime;

public record RedemptionHistoryResponse(
        Long id,
        Long memberId,
        String memberName,
        Long rewardId,
        String rewardName,
        long pointsSpent,
        LocalDateTime createdAt
) {
}