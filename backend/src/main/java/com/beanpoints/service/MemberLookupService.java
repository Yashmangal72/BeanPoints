package com.beanpoints.service;

import com.beanpoints.dto.MemberLookupResponse;
import com.beanpoints.entity.Member;
import com.beanpoints.entity.MembershipTier;
import com.beanpoints.entity.PointTransaction;
import com.beanpoints.entity.Reward;
import com.beanpoints.repository.MemberLookupRepository;
import com.beanpoints.repository.PointTransactionRepository;
import com.beanpoints.repository.RewardRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

/** The member-facing "check my points" lookup. */
@Service
public class MemberLookupService {

    private static final int RECENT_LIMIT = 5;
    private static final int EXPIRY_DAYS = 30;

    private final MemberLookupRepository memberLookupRepository;
    private final PointTransactionRepository pointTransactionRepository;
    private final RewardRepository rewardRepository;
    private final MembershipTierService membershipTierService;
    private final PointExpiryService pointExpiryService;

    public MemberLookupService(
            MemberLookupRepository memberLookupRepository,
            PointTransactionRepository pointTransactionRepository,
            RewardRepository rewardRepository,
            MembershipTierService membershipTierService,
            PointExpiryService pointExpiryService
    ) {
        this.memberLookupRepository = memberLookupRepository;
        this.pointTransactionRepository = pointTransactionRepository;
        this.rewardRepository = rewardRepository;
        this.membershipTierService = membershipTierService;
        this.pointExpiryService = pointExpiryService;
    }

    /**
     * Empty when the phone is unknown, the date of birth is wrong, or the
     * member has no date of birth on file. The caller must not say which.
     */
    @Transactional
    public Optional<MemberLookupResponse> lookup(
            String phone,
            LocalDate dateOfBirth
    ) {
        Member member = memberLookupRepository.findByPhone(phone).orElse(null);

        if (member == null
                || member.getDateOfBirth() == null
                || !member.getDateOfBirth().equals(dateOfBirth)) {
            return Optional.empty();
        }

        // Settle expired points first so the balance shown is the real one
        pointExpiryService.expirePointsForMember(member.getId());

        return Optional.of(buildResponse(member));
    }

    private MemberLookupResponse buildResponse(Member member) {
        // ----- tier progress -----
        MembershipTier[] tiers = MembershipTier.values();
        int nextIndex = member.getTier().ordinal() + 1;
        MembershipTier nextTier = nextIndex < tiers.length ? tiers[nextIndex] : null;

        Long pointsToNext = null;
        int progress = 100;

        if (nextTier != null) {
            long current = membershipTierService.getThreshold(member.getTier());
            long target = membershipTierService.getThreshold(nextTier);
            long span = Math.max(1, target - current);
            long done = member.getLifetimePoints() - current;

            pointsToNext = Math.max(0, target - member.getLifetimePoints());
            progress = (int) Math.min(100, Math.max(0, done * 100 / span));
        }

        // ----- points that expire soon -----
        LocalDateTime now = LocalDateTime.now();
        long expiring = 0;
        LocalDate firstExpiry = null;

        for (Object[] row : memberLookupRepository.findExpiringLots(
                member.getId(), now, now.plusDays(EXPIRY_DAYS)
        )) {
            expiring += ((Number) row[0]).longValue();

            if (firstExpiry == null) {
                firstExpiry = ((LocalDateTime) row[1]).toLocalDate();
            }
        }

        // ----- recent activity, with plain labels (never staff notes) -----
        List<MemberLookupResponse.Activity> activity = new ArrayList<>();

        for (PointTransaction transaction : pointTransactionRepository
                .findByMember_IdOrderByCreatedAtDesc(
                        member.getId(),
                        PageRequest.of(0, RECENT_LIMIT)
                )) {
            activity.add(new MemberLookupResponse.Activity(
                    labelFor(transaction),
                    transaction.getPointsDelta(),
                    transaction.getCreatedAt()
            ));
        }

        // ----- rewards on offer -----
        List<MemberLookupResponse.RewardOption> rewards = new ArrayList<>();

        for (Reward reward : rewardRepository.findAllByOrderByPointsCostAscIdAsc()) {
            if (reward.isActive()) {
                rewards.add(new MemberLookupResponse.RewardOption(
                        reward.getId(),
                        reward.getName(),
                        reward.getDescription(),
                        reward.getPointsCost(),
                        member.getPointsBalance() >= reward.getPointsCost()
                ));
            }
        }

        return new MemberLookupResponse(
                member.getFullName(),
                member.getTier(),
                member.getPointsBalance(),
                nextTier,
                pointsToNext,
                progress,
                expiring,
                firstExpiry,
                activity,
                rewards
        );
    }

    private String labelFor(PointTransaction transaction) {
        String description = transaction.getDescription() == null
                ? ""
                : transaction.getDescription();

        return switch (transaction.getType()) {
            case EARNED -> description.startsWith("Welcome bonus")
                    ? "Welcome bonus"
                    : "Points earned";
            case REDEEMED -> "Reward redeemed";
            case EXPIRED -> "Points expired";
            case ADJUSTED -> description.startsWith("Voided purchase")
                    ? "Purchase cancelled"
                    : "Adjustment";
        };
    }
}