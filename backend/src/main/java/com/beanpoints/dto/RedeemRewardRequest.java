package com.beanpoints.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record RedeemRewardRequest(

        @NotNull(message = "Member ID is required")
        @Positive(message = "Member ID must be positive")
        Long memberId,

        @NotNull(message = "Reward ID is required")
        @Positive(message = "Reward ID must be positive")
        Long rewardId
) {
}