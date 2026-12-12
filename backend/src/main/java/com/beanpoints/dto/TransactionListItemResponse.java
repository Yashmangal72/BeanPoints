package com.beanpoints.dto;

import com.beanpoints.entity.PointTransactionType;

import java.time.LocalDateTime;

public record TransactionListItemResponse(
        Long id,
        Long memberId,
        String memberName,
        PointTransactionType type,
        long pointsDelta,
        String description,
        LocalDateTime createdAt
) {
}