package com.beanpoints.service;

import com.beanpoints.dto.EarningRulesResponse;
import com.beanpoints.dto.PageResponse;
import com.beanpoints.dto.PurchaseResponse;
import com.beanpoints.dto.RecordPurchaseRequest;
import com.beanpoints.entity.Member;
import com.beanpoints.entity.MembershipTier;
import com.beanpoints.entity.PointLot;
import com.beanpoints.entity.PointTransaction;
import com.beanpoints.entity.PointTransactionType;
import com.beanpoints.entity.Purchase;
import com.beanpoints.exception.ResourceNotFoundException;
import com.beanpoints.mapper.PurchaseMapper;
import com.beanpoints.repository.MemberRepository;
import com.beanpoints.repository.PointLotRepository;
import com.beanpoints.repository.PointTransactionRepository;
import com.beanpoints.repository.PurchaseRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class PurchaseService {

    private final MemberRepository memberRepository;
    private final PurchaseRepository purchaseRepository;
    private final PointTransactionRepository pointTransactionRepository;
    private final PointLotRepository pointLotRepository;
    private final PurchaseMapper purchaseMapper;
    private final MembershipTierService membershipTierService;
    private final PointsRules pointsRules;

    public PurchaseService(
            MemberRepository memberRepository,
            PurchaseRepository purchaseRepository,
            PointTransactionRepository pointTransactionRepository,
            PointLotRepository pointLotRepository,
            PurchaseMapper purchaseMapper,
            MembershipTierService membershipTierService,
            PointsRules pointsRules
    ) {
        this.memberRepository = memberRepository;
        this.purchaseRepository = purchaseRepository;
        this.pointTransactionRepository = pointTransactionRepository;
        this.pointLotRepository = pointLotRepository;
        this.purchaseMapper = purchaseMapper;
        this.membershipTierService = membershipTierService;
        this.pointsRules = pointsRules;
    }

    @Transactional
    public PurchaseResponse recordPurchase(
            RecordPurchaseRequest request
    ) {
        Member member = memberRepository
                .findByIdForUpdate(request.memberId())
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Member not found with id: "
                                        + request.memberId()
                        )
                );

        BigDecimal amount = request.amount();

        // The tier BEFORE this purchase decides the multiplier
        long pointsEarned = pointsRules
                .calculate(amount, member.getTier())
                .totalPoints();

        Purchase purchase = new Purchase(
                member,
                amount,
                pointsEarned
        );

        Purchase savedPurchase = purchaseRepository.save(purchase);

        if (pointsEarned > 0) {
            member.addEarnedPoints(pointsEarned);

            MembershipTier calculatedTier =
                    membershipTierService.determineTier(
                            member.getLifetimePoints()
                    );

            member.upgradeTier(calculatedTier);

            LocalDateTime expiresAt = savedPurchase
                    .getCreatedAt()
                    .plusDays(pointsRules.getExpiryDays());

            pointTransactionRepository.save(
                    new PointTransaction(
                            member,
                            savedPurchase,
                            PointTransactionType.EARNED,
                            pointsEarned,
                            "Points earned from purchase #"
                                    + savedPurchase.getId()
                    )
            );

            pointLotRepository.save(
                    new PointLot(
                            member,
                            savedPurchase,
                            pointsEarned,
                            expiresAt
                    )
            );
        }

        return purchaseMapper.toResponse(savedPurchase);
    }

    // The earning rules, for the screens' live points preview.
    public EarningRulesResponse getEarningRules() {
        Map<String, BigDecimal> multipliers = new LinkedHashMap<>();

        for (MembershipTier tier : MembershipTier.values()) {
            multipliers.put(
                    tier.name(),
                    pointsRules.getMultipliers().get(tier)
            );
        }

        return new EarningRulesResponse(
                pointsRules.getAmountPerBlock(),
                pointsRules.getPointsPerBlock(),
                pointsRules.getExpiryDays(),
                pointsRules.getMinPurchaseAmount(),
                pointsRules.getWelcomeBonusPoints(),
                multipliers
        );
    }

    @Transactional(readOnly = true)
    public PageResponse<PurchaseResponse> getPurchaseHistory(
            Pageable pageable
    ) {
        Page<PurchaseResponse> purchases = purchaseRepository
                .findAll(pageable)
                .map(purchaseMapper::toResponse);

        return PageResponse.from(purchases);
    }
}