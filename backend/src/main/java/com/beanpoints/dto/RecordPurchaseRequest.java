package com.beanpoints.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.math.BigDecimal;

public record RecordPurchaseRequest(

        @NotNull(message = "Member ID is required")
        @Positive(message = "Member ID must be positive")
        Long memberId,

        @NotNull(message = "Purchase amount is required")
        @DecimalMin(
                value = "0.01",
                message = "Purchase amount must be greater than zero"
        )
        @Digits(
                integer = 10,
                fraction = 2,
                message = "Purchase amount must have at most 10 integer digits and 2 decimal places"
        )
        BigDecimal amount
) {
}