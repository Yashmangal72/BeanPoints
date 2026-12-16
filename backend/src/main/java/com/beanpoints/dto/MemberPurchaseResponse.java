package com.beanpoints.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record MemberPurchaseResponse(
        Long id,
        BigDecimal amount,
        long pointsEarned,
        LocalDateTime createdAt,
        boolean voided
) {
}