package com.beanpoints.service;

import com.beanpoints.entity.MembershipTier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.EnumMap;
import java.util.Map;

@Component
public class PointsRules {

    // Result of one calculation. bonusPoints is what the tier multiplier added.
    public record Calculation(
            long basePoints,
            long bonusPoints,
            long totalPoints,
            BigDecimal multiplier
    ) {
    }

    private final BigDecimal minPurchaseAmount;
    private final BigDecimal amountPerBlock;
    private final long pointsPerBlock;
    private final long expiryDays;
    private final long welcomeBonusPoints;
    private final Map<MembershipTier, BigDecimal> multipliers =
            new EnumMap<>(MembershipTier.class);

    public PointsRules(
            @Value("${beanpoints.points.min-purchase-amount:99}")
            BigDecimal minPurchaseAmount,
            @Value("${beanpoints.points.amount-per-block:100}")
            BigDecimal amountPerBlock,
            @Value("${beanpoints.points.points-per-block:10}")
            long pointsPerBlock,
            @Value("${beanpoints.points.expiry-days:90}")
            long expiryDays,
            @Value("${beanpoints.points.welcome-bonus:50}")
            long welcomeBonusPoints,
            @Value("${beanpoints.multipliers.bronze:1.0}")
            BigDecimal bronzeMultiplier,
            @Value("${beanpoints.multipliers.silver:1.2}")
            BigDecimal silverMultiplier,
            @Value("${beanpoints.multipliers.gold:1.5}")
            BigDecimal goldMultiplier,
            @Value("${beanpoints.multipliers.platinum:1.8}")
            BigDecimal platinumMultiplier
    ) {
        if (minPurchaseAmount.signum() < 0
                || amountPerBlock.signum() <= 0
                || pointsPerBlock <= 0
                || expiryDays <= 0
                || welcomeBonusPoints < 0) {
            throw new IllegalArgumentException(
                    "Invalid beanpoints.points.* settings"
            );
        }

        this.minPurchaseAmount = minPurchaseAmount;
        this.amountPerBlock = amountPerBlock;
        this.pointsPerBlock = pointsPerBlock;
        this.expiryDays = expiryDays;
        this.welcomeBonusPoints = welcomeBonusPoints;

        multipliers.put(MembershipTier.BRONZE, bronzeMultiplier);
        multipliers.put(MembershipTier.SILVER, silverMultiplier);
        multipliers.put(MembershipTier.GOLD, goldMultiplier);
        multipliers.put(MembershipTier.PLATINUM, platinumMultiplier);

        for (BigDecimal multiplier : multipliers.values()) {
            // A multiplier below 1 would take points away
            if (multiplier.compareTo(BigDecimal.ONE) < 0) {
                throw new IllegalArgumentException(
                        "Tier multipliers must be at least 1.0"
                );
            }
        }
    }

    /**
     * @param tier the member's tier BEFORE this purchase. A purchase that
     *             upgrades the member earns at the old rate; the new
     *             multiplier applies from the next purchase.
     */
    public Calculation calculate(BigDecimal amount, MembershipTier tier) {
        BigDecimal multiplier = multipliers.get(tier);

        if (amount.compareTo(minPurchaseAmount) < 0) {
            return new Calculation(0, 0, 0, multiplier);
        }

        long base = amount
                .multiply(BigDecimal.valueOf(pointsPerBlock))
                .divide(amountPerBlock, 0, RoundingMode.DOWN)
                .longValueExact();

        long total = BigDecimal.valueOf(base)
                .multiply(multiplier)
                .setScale(0, RoundingMode.DOWN)
                .longValueExact();

        return new Calculation(base, total - base, total, multiplier);
    }

    public BigDecimal getMinPurchaseAmount() {
        return minPurchaseAmount;
    }

    public BigDecimal getAmountPerBlock() {
        return amountPerBlock;
    }

    public long getPointsPerBlock() {
        return pointsPerBlock;
    }

    public long getExpiryDays() {
        return expiryDays;
    }

    public long getWelcomeBonusPoints() {
        return welcomeBonusPoints;
    }

    public Map<MembershipTier, BigDecimal> getMultipliers() {
        return Map.copyOf(multipliers);
    }
}