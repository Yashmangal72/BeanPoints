package com.beanpoints.dto;

import java.time.LocalDateTime;

public record VoidPurchaseResponse(
        Long purchaseId,
        Long memberId,
        String memberName,
        long pointsRemoved,
        long pointsAlreadyUsed,
        long pointsBalance,
        LocalDateTime voidedAt
) {
}