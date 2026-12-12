package com.beanpoints.dto;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

/**
 * Revenue fields are null when the caller is a STAFF member
 * (money figures are only for OWNER and MANAGER).
 */
public record DashboardResponse(
        int periodDays,
        Totals totals,
        PeriodStats period,
        Map<String, Long> tierDistribution,
        List<RecentActivityResponse> recentActivity,
        List<TopRewardResponse> topRewards
) {

    /** All-time figures. */
    public record Totals(
            long members,
            long purchases,
            BigDecimal revenue,
            long redemptions,
            long pointsIssued,
            long pointsRedeemed,
            long pointsExpired,
            long outstandingPoints
    ) {
    }

    /** Figures for the last {@code periodDays} days, including today. */
    public record PeriodStats(
            long newMembers,
            long purchases,
            BigDecimal revenue,
            long redemptions,
            long pointsIssued,
            long pointsRedeemed
    ) {
    }
}