package com.beanpoints.dto;

import com.beanpoints.entity.PointTransactionType;

import java.time.LocalDateTime;

public record PointTransactionResponse(
        Long id,
        Long memberId,
        Long purchaseId,
        Long redemptionId,
        PointTransactionType type,
        long pointsDelta,
        String description,
        LocalDateTime createdAt
) {
}