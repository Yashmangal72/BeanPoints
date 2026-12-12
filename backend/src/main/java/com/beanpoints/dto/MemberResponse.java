package com.beanpoints.dto;

import com.beanpoints.entity.MembershipTier;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record MemberResponse(
        Long id,
        String fullName,
        String phone,
        String email,
        LocalDate dateOfBirth,
        MembershipTier tier,
        long pointsBalance,
        long lifetimePoints,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}