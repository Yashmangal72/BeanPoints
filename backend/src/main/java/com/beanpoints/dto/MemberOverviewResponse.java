package com.beanpoints.dto;

import com.beanpoints.entity.MembershipTier;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Everything the Member Details page needs in one call:
 * the profile, lifetime numbers and progress towards the next tier.
 * nextTier, nextTierThreshold and pointsToNextTier are null for PLATINUM.
 */
public record MemberOverviewResponse(
        MemberResponse member,
        long totalPurchases,
        BigDecimal totalSpent,
        long pointsEarned,
        long pointsRedeemed,
        long totalRedemptions,
        LocalDateTime lastPurchaseAt,
        MembershipTier nextTier,
        Long nextTierThreshold,
        Long pointsToNextTier,
        int tierProgressPercent
) {
}