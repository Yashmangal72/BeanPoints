package com.beanpoints.service;

import com.beanpoints.dto.PageResponse;
import com.beanpoints.dto.RedeemRewardRequest;
import com.beanpoints.dto.RedemptionHistoryResponse;
import com.beanpoints.dto.RedemptionResponse;
import com.beanpoints.entity.Member;
import com.beanpoints.entity.PointLot;
import com.beanpoints.entity.PointTransaction;
import com.beanpoints.entity.PointTransactionType;
import com.beanpoints.entity.Redemption;
import com.beanpoints.entity.Reward;
import com.beanpoints.exception.BusinessRuleException;
import com.beanpoints.exception.ResourceNotFoundException;
import com.beanpoints.repository.MemberRepository;
import com.beanpoints.repository.PointLotRepository;
import com.beanpoints.repository.PointTransactionRepository;
import com.beanpoints.repository.RedemptionRepository;
import com.beanpoints.repository.RewardRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class RedemptionService {

    private static final int MAX_PAGE_SIZE = 50;

    private final MemberRepository memberRepository;
    private final RewardRepository rewardRepository;
    private final RedemptionRepository redemptionRepository;
    private final PointLotRepository pointLotRepository;
    private final PointTransactionRepository pointTransactionRepository;

    public RedemptionService(
            MemberRepository memberRepository,
            RewardRepository rewardRepository,
            RedemptionRepository redemptionRepository,
            PointLotRepository pointLotRepository,
            PointTransactionRepository pointTransactionRepository
    ) {
        this.memberRepository = memberRepository;
        this.rewardRepository = rewardRepository;
        this.redemptionRepository = redemptionRepository;
        this.pointLotRepository = pointLotRepository;
        this.pointTransactionRepository = pointTransactionRepository;
    }

    @Transactional
    public RedemptionResponse redeemReward(RedeemRewardRequest request) {
        Member member = memberRepository
                .findByIdForUpdate(request.memberId())
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Member not found with id: "
                                        + request.memberId()
                        )
                );

        Reward reward = rewardRepository.findById(request.rewardId())
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Reward not found with id: "
                                        + request.rewardId()
                        )
                );

        if (!reward.isActive()) {
            throw new BusinessRuleException(
                    "This reward is currently inactive"
            );
        }

        LocalDateTime now = LocalDateTime.now();

        List<PointLot> expiredLots =
                pointLotRepository.findExpiredLotsForUpdate(
                        member.getId(),
                        now
                );

        long expiredPoints = 0;

        for (PointLot lot : expiredLots) {
            long remaining = lot.getRemainingPoints();

            if (remaining > 0) {
                lot.expire();
                expiredPoints = Math.addExact(expiredPoints, remaining);

                pointTransactionRepository.save(
                        new PointTransaction(
                                member,
                                null,
                                null,
                                PointTransactionType.EXPIRED,
                                -remaining,
                                "Points expired from lot #" + lot.getId()
                        )
                );
            }
        }

        if (expiredPoints > 0) {
            member.removeExpiredPoints(expiredPoints);
        }

        List<PointLot> eligibleLots =
                pointLotRepository.findEligibleLotsForUpdate(
                        member.getId(),
                        now
                );

        long availablePoints = 0;

        for (PointLot lot : eligibleLots) {
            availablePoints = Math.addExact(
                    availablePoints,
                    lot.getRemainingPoints()
            );
        }

        long pointsCost = reward.getPointsCost();

        if (availablePoints < pointsCost) {
            throw new BusinessRuleException(
                    "Insufficient eligible points. Required: "
                            + pointsCost + ", available: " + availablePoints
            );
        }

        long pointsToConsume = pointsCost;

        for (PointLot lot : eligibleLots) {
            if (pointsToConsume == 0) {
                break;
            }

            long consumed = Math.min(
                    lot.getRemainingPoints(),
                    pointsToConsume
            );

            lot.consume(consumed);
            pointsToConsume -= consumed;
        }

        member.spendPoints(pointsCost);

        Redemption redemption = redemptionRepository.save(
                new Redemption(member, reward, pointsCost)
        );

        pointTransactionRepository.save(
                new PointTransaction(
                        member,
                        redemption,
                        PointTransactionType.REDEEMED,
                        -pointsCost,
                        "Redeemed reward: " + reward.getName()
                )
        );

        return new RedemptionResponse(
                redemption.getId(),
                member.getId(),
                member.getFullName(),
                reward.getId(),
                reward.getName(),
                pointsCost,
                member.getPointsBalance(),
                redemption.getCreatedAt()
        );
    }

    @Transactional(readOnly = true)
    public PageResponse<RedemptionHistoryResponse> getRedemptionHistory(
            int page,
            int size
    ) {
        int safeSize = size < 1 ? 10 : Math.min(size, MAX_PAGE_SIZE);

        Pageable pageable = PageRequest.of(
                Math.max(page, 0),
                safeSize,
                Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id"))
        );

        return PageResponse.from(
                redemptionRepository.findAllWithMemberAndReward(pageable)
                        .map(redemption -> new RedemptionHistoryResponse(
                                redemption.getId(),
                                redemption.getMember().getId(),
                                redemption.getMember().getFullName(),
                                redemption.getReward().getId(),
                                redemption.getReward().getName(),
                                redemption.getPointsSpent(),
                                redemption.getCreatedAt()
                        ))
        );
    }
}