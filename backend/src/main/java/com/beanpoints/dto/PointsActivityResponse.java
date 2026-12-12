package com.beanpoints.dto;

import java.time.LocalDate;

public record PointsActivityResponse(
        LocalDate date,
        long pointsEarned,
        long pointsRedeemed
) {
}