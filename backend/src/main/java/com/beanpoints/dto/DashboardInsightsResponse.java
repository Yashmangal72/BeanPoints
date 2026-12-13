package com.beanpoints.dto;

import com.beanpoints.entity.MembershipTier;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Extra dashboard panels: points about to expire and the top earners.
 * No money figures here, so STAFF can see it too.
 */
public record DashboardInsightsResponse(
        int periodDays,
        ExpiringSoon expiringSoon,
        List<TopMember> topMembers
) {

    /** Points that will expire within 7 and 30 days, and who is affected first. */
    public record ExpiringSoon(
            long points7Days,
            long members7Days,
            long points30Days,
            long members30Days,
            List<ExpiringMember> soonest
    ) {
    }

    /** One member's points expiring within 30 days, and the earliest date. */
    public record ExpiringMember(
            Long memberId,
            String memberName,
            long points,
            LocalDateTime firstExpiry
    ) {
    }

    /** Points earned from purchases in the selected period. */
    public record TopMember(
            Long memberId,
            String memberName,
            MembershipTier tier,
            long pointsEarned
    ) {
    }
}