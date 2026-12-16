package com.beanpoints.service;

import com.beanpoints.dto.CreateMemberRequest;
import com.beanpoints.dto.MemberOverviewResponse;
import com.beanpoints.dto.MemberPurchaseResponse;
import com.beanpoints.dto.MemberRedemptionResponse;
import com.beanpoints.dto.MemberResponse;
import com.beanpoints.dto.PageResponse;
import com.beanpoints.dto.UpdateMemberRequest;
import com.beanpoints.entity.Member;
import com.beanpoints.entity.MembershipTier;
import com.beanpoints.entity.PointLot;
import com.beanpoints.entity.PointTransaction;
import com.beanpoints.entity.PointTransactionType;
import com.beanpoints.exception.DuplicateResourceException;
import com.beanpoints.exception.ResourceNotFoundException;
import com.beanpoints.mapper.MemberMapper;
import com.beanpoints.repository.MemberRepository;
import com.beanpoints.repository.PointLotRepository;
import com.beanpoints.repository.PointTransactionRepository;
import com.beanpoints.repository.PurchaseRepository;
import com.beanpoints.repository.RedemptionRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class MemberService {

    private static final int MAX_PAGE_SIZE = 50;

    private final MemberRepository memberRepository;
    private final PurchaseRepository purchaseRepository;
    private final RedemptionRepository redemptionRepository;
    private final MemberMapper memberMapper;
    private final MembershipTierService membershipTierService;
    private final PointsRules pointsRules;
    private final PointLotRepository pointLotRepository;
    private final PointTransactionRepository pointTransactionRepository;

    public MemberService(
            MemberRepository memberRepository,
            PurchaseRepository purchaseRepository,
            RedemptionRepository redemptionRepository,
            MemberMapper memberMapper,
            MembershipTierService membershipTierService,
            PointsRules pointsRules,
            PointLotRepository pointLotRepository,
            PointTransactionRepository pointTransactionRepository
    ) {
        this.memberRepository = memberRepository;
        this.purchaseRepository = purchaseRepository;
        this.redemptionRepository = redemptionRepository;
        this.memberMapper = memberMapper;
        this.membershipTierService = membershipTierService;
        this.pointsRules = pointsRules;
        this.pointLotRepository = pointLotRepository;
        this.pointTransactionRepository = pointTransactionRepository;
    }

    // ------------------------------------------------------------
    // List + counts
    // ------------------------------------------------------------

    /**
     * @param search text matched against name, phone and email (maybe null)
     * @param tier   only this tier, or null for every tier
     * @param sort   newest (default) | oldest | name | points
     */
    @Transactional(readOnly = true)
    public PageResponse<MemberResponse> getAllMembers(
            String search,
            MembershipTier tier,
            String sort,
            int page,
            int size
    ) {
        Pageable pageable = PageRequest.of(
                Math.max(page, 0),
                clampSize(size),
                memberSort(sort)
        );

        String query = search == null ? "" : search.trim();
        boolean allTiers = tier == null;
        MembershipTier tierValue = allTiers ? MembershipTier.BRONZE : tier;

        Page<Member> members = memberRepository.search(
                query,
                tierValue,
                allTiers,
                pageable
        );

        return PageResponse.from(members.map(memberMapper::toResponse));
    }

    /** { ALL: 1284, BRONZE: 526, SILVER: 436, GOLD: 233, PLATINUM: 89 } */
    @Transactional(readOnly = true)
    public Map<String, Long> getTierCounts() {
        Map<String, Long> byTier = new LinkedHashMap<>();

        for (MembershipTier tier : MembershipTier.values()) {
            byTier.put(tier.name(), 0L);
        }

        long total = 0;

        for (Object[] row : memberRepository.countByTier()) {
            MembershipTier tier = (MembershipTier) row[0];
            long count = ((Number) row[1]).longValue();

            byTier.put(tier.name(), count);
            total += count;
        }

        Map<String, Long> counts = new LinkedHashMap<>();
        counts.put("ALL", total);
        counts.putAll(byTier);

        return counts;
    }

    // ------------------------------------------------------------
    // One member
    // ------------------------------------------------------------

    @Transactional(readOnly = true)
    public MemberResponse getMemberById(Long id) {
        return memberMapper.toResponse(findMember(id));
    }

    @Transactional(readOnly = true)
    public MemberOverviewResponse getMemberOverview(Long id) {
        Member member = findMember(id);

        BigDecimal totalSpent = purchaseRepository.sumAmountByMemberId(id);
        Long pointsRedeemed = redemptionRepository.sumPointsSpentByMemberId(id);

        // Progress is measured in lifetime points, the same number the tier is based on
        MembershipTier[] tiers = MembershipTier.values();
        int nextIndex = member.getTier().ordinal() + 1;
        MembershipTier nextTier = nextIndex < tiers.length ? tiers[nextIndex] : null;

        Long nextThreshold = null;
        Long pointsToNext = null;
        int progress = 100;

        if (nextTier != null) {
            long currentThreshold =
                    membershipTierService.getThreshold(member.getTier());
            long target = membershipTierService.getThreshold(nextTier);
            long span = Math.max(1, target - currentThreshold);
            long done = member.getLifetimePoints() - currentThreshold;

            nextThreshold = target;
            pointsToNext = Math.max(0, target - member.getLifetimePoints());
            progress = (int) Math.min(100, Math.max(0, done * 100 / span));
        }

        return new MemberOverviewResponse(
                memberMapper.toResponse(member),
                purchaseRepository.countByMember_Id(id),
                totalSpent != null ? totalSpent : BigDecimal.ZERO,
                member.getLifetimePoints(),
                pointsRedeemed != null ? pointsRedeemed : 0L,
                redemptionRepository.countByMember_Id(id),
                purchaseRepository.findLastPurchaseAt(id),
                nextTier,
                nextThreshold,
                pointsToNext,
                progress
        );
    }

    @Transactional(readOnly = true)
    public PageResponse<MemberPurchaseResponse> getMemberPurchases(
            Long id,
            int page,
            int size
    ) {
        requireMember(id);

        Pageable pageable = PageRequest.of(
                Math.max(page, 0),
                clampSize(size),
                Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id"))
        );

        return PageResponse.from(
                purchaseRepository.findByMember_Id(id, pageable)
                        .map(purchase -> new MemberPurchaseResponse(
                                purchase.getId(),
                                purchase.getAmount(),
                                purchase.getPointsEarned(),
                                purchase.getCreatedAt(),
                                purchase.isVoided()
                        ))
        );
    }

    @Transactional(readOnly = true)
    public PageResponse<MemberRedemptionResponse> getMemberRedemptions(
            Long id,
            int page,
            int size
    ) {
        requireMember(id);

        Pageable pageable = PageRequest.of(
                Math.max(page, 0),
                clampSize(size),
                Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id"))
        );

        return PageResponse.from(
                redemptionRepository.findByMemberIdWithReward(id, pageable)
                        .map(redemption -> new MemberRedemptionResponse(
                                redemption.getId(),
                                redemption.getReward().getId(),
                                redemption.getReward().getName(),
                                redemption.getPointsSpent(),
                                redemption.getCreatedAt()
                        ))
        );
    }

    // ------------------------------------------------------------
    // Create + update
    // ------------------------------------------------------------

    @Transactional
    public MemberResponse createMember(CreateMemberRequest request) {
        String phone = request.phone().trim();
        String email = normalizeEmail(request.email());

        if (memberRepository.existsByPhone(phone)) {
            throw new DuplicateResourceException(
                    "A member with this phone number already exists"
            );
        }

        if (email != null && memberRepository.existsByEmail(email)) {
            throw new DuplicateResourceException(
                    "A member with this email already exists"
            );
        }

        Member member = memberMapper.toEntity(request);

        Member saved = memberRepository.save(member);

        grantWelcomeBonus(saved);

        saved.upgradeTier(
                membershipTierService.determineTier(
                        saved.getLifetimePoints()
                )
        );

        return memberMapper.toResponse(saved);
    }

    @Transactional
    public MemberResponse updateMember(
            Long id,
            UpdateMemberRequest request
    ) {
        Member member = memberRepository.findByIdForUpdate(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Member not found with id: " + id
                        )
                );

        String phone = request.phone().trim();
        String email = normalizeEmail(request.email());

        if (memberRepository.existsByPhoneAndIdNot(phone, id)) {
            throw new DuplicateResourceException(
                    "A member with this phone number already exists"
            );
        }

        if (email != null
                && memberRepository.existsByEmailAndIdNot(email, id)) {
            throw new DuplicateResourceException(
                    "A member with this email already exists"
            );
        }

        memberMapper.updateEntity(member, request);

        member.upgradeTier(
                membershipTierService.determineTier(
                        member.getLifetimePoints()
                )
        );

        return memberMapper.toResponse(member);
    }

    // ------------------------------------------------------------
    // Helpers
    // ------------------------------------------------------------

    // Every new member starts with the welcome bonus. It is recorded like any other
    // earned points (a transaction + a lot that expires), so redeeming and expiry
    // treat it exactly like points from a purchase.
    private void grantWelcomeBonus(Member member) {
        long bonus = pointsRules.getWelcomeBonusPoints();

        if (bonus <= 0) {
            return;
        }

        member.addEarnedPoints(bonus);

        pointTransactionRepository.save(
                new PointTransaction(
                        member,
                        null,
                        null,
                        PointTransactionType.EARNED,
                        bonus,
                        "Welcome bonus"
                )
        );

        pointLotRepository.save(
                new PointLot(
                        member,
                        null,
                        bonus,
                        LocalDateTime.now().plusDays(
                                pointsRules.getExpiryDays()
                        )
                )
        );
    }

    private Member findMember(Long id) {
        return memberRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Member not found with id: " + id
                        )
                );
    }

    private void requireMember(Long id) {
        if (!memberRepository.existsById(id)) {
            throw new ResourceNotFoundException(
                    "Member not found with id: " + id
            );
        }
    }

    private int clampSize(int size) {
        if (size < 1) {
            return 10;
        }

        return Math.min(size, MAX_PAGE_SIZE);
    }

    // Only these four sort orders exist, so a client can never send a bad column name.
    // "id" is the tie-breaker that keeps pages stable when values are equal.
    private Sort memberSort(String sort) {
        String key = sort == null ? "newest" : sort;

        return switch (key) {
            case "oldest" -> Sort.by(
                    Sort.Order.asc("createdAt"), Sort.Order.asc("id"));
            case "name" -> Sort.by(
                    Sort.Order.asc("fullName"), Sort.Order.desc("id"));
            case "points" -> Sort.by(
                    Sort.Order.desc("pointsBalance"), Sort.Order.desc("id"));
            default -> Sort.by(
                    Sort.Order.desc("createdAt"), Sort.Order.desc("id"));
        };
    }

    private String normalizeEmail(String email) {
        if (email == null || email.isBlank()) {
            return null;
        }

        return email.trim();
    }
}