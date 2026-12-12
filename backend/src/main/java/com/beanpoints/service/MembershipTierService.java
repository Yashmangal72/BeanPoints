package com.beanpoints.service;

import com.beanpoints.entity.MembershipTier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class MembershipTierService {

    private final long bronzeThreshold;
    private final long silverThreshold;
    private final long goldThreshold;
    private final long platinumThreshold;

    public MembershipTierService(
            @Value("${beanpoints.tiers.bronze:0}") long bronzeThreshold,
            @Value("${beanpoints.tiers.silver:500}") long silverThreshold,
            @Value("${beanpoints.tiers.gold:2000}") long goldThreshold,
            @Value("${beanpoints.tiers.platinum:5000}") long platinumThreshold
    ) {
        if (bronzeThreshold < 0
                || silverThreshold <= bronzeThreshold
                || goldThreshold <= silverThreshold
                || platinumThreshold <= goldThreshold) {
            throw new IllegalArgumentException(
                    "Tier thresholds must be non-negative and strictly increasing"
            );
        }

        this.bronzeThreshold = bronzeThreshold;
        this.silverThreshold = silverThreshold;
        this.goldThreshold = goldThreshold;
        this.platinumThreshold = platinumThreshold;
    }

    public MembershipTier determineTier(long lifetimePoints) {
        if (lifetimePoints >= platinumThreshold) {
            return MembershipTier.PLATINUM;
        }

        if (lifetimePoints >= goldThreshold) {
            return MembershipTier.GOLD;
        }

        if (lifetimePoints >= silverThreshold) {
            return MembershipTier.SILVER;
        }

        return MembershipTier.BRONZE;
    }

    public long getThreshold(MembershipTier tier) {
        return switch (tier) {
            case BRONZE -> bronzeThreshold;
            case SILVER -> silverThreshold;
            case GOLD -> goldThreshold;
            case PLATINUM -> platinumThreshold;
        };
    }
}