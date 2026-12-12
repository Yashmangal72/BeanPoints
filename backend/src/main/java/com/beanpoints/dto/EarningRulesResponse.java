package com.beanpoints.dto;

import java.math.BigDecimal;
import java.util.Map;


public record EarningRulesResponse(
        BigDecimal amountPerBlock,
        long pointsPerBlock,
        long expiryDays,
        BigDecimal minPurchaseAmount,
        long welcomeBonusPoints,
        Map<String, BigDecimal> tierMultipliers
) {
}