package com.beanpoints.dto;

import java.math.BigDecimal;

/** What voiding a purchase would do, shown before the person confirms. */
public record VoidPurchasePreviewResponse(
        Long purchaseId,
        String memberName,
        BigDecimal amount,
        long pointsEarned,
        long pointsRemovable,
        long pointsAlreadyUsed,
        boolean alreadyVoided
) {
}