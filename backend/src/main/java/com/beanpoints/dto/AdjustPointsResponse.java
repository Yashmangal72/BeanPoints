package com.beanpoints.dto;

import com.beanpoints.entity.MembershipTier;

import java.time.LocalDateTime;

public record AdjustPointsResponse(
        Long transactionId,
        Long memberId,
        String memberName,
        long pointsDelta,
        long pointsBalance,
        MembershipTier tier,
        LocalDateTime createdAt
) {
}