package com.beanpoints.dto;

import com.beanpoints.entity.MembershipTier;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Everything a member may see about themselves. It deliberately leaves out
 * internal details (ids, phone, email, staff notes and adjustment reasons).
 */
public record MemberLookupResponse(
        String fullName,
        MembershipTier tier,
        long pointsBalance,
        MembershipTier nextTier,
        Long pointsToNextTier,
        int tierProgressPercent,
        long expiringPoints30Days,
        LocalDate firstExpiryDate,
        List<Activity> recentActivity,
        List<RewardOption> rewards
) {

    /** One line of history with a plain label instead of internal notes. */
    public record Activity(
            String label,
            long pointsDelta,
            LocalDateTime createdAt
    ) {
    }

    public record RewardOption(
            Long id,
            String name,
            String description,
            long pointsCost,
            boolean canAfford
    ) {
    }
}