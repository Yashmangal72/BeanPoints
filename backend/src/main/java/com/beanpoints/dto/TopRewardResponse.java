package com.beanpoints.dto;

public record TopRewardResponse(
        Long rewardId,
        String name,
        long pointsCost,
        long redemptions
) {
}