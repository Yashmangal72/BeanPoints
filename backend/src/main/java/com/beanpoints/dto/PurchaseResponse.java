package com.beanpoints.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record PurchaseResponse(
        Long id,
        Long memberId,
        String memberName,
        BigDecimal amount,
        long pointsEarned,
        long pointsBalance,
        LocalDateTime createdAt,
        boolean voided,
        LocalDateTime voidedAt,
        String voidReason
) {
}