package com.beanpoints.service;

import com.beanpoints.dto.AdjustPointsRequest;
import com.beanpoints.dto.AdjustPointsResponse;
import com.beanpoints.entity.Member;
import com.beanpoints.entity.PointLot;
import com.beanpoints.entity.PointTransaction;
import com.beanpoints.entity.PointTransactionType;
import com.beanpoints.exception.BusinessRuleException;
import com.beanpoints.exception.ResourceNotFoundException;
import com.beanpoints.repository.MemberRepository;
import com.beanpoints.repository.PointLotRepository;
import com.beanpoints.repository.PointTransactionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Manual corrections by a manager or owner (a wrong amount, a goodwill bonus).
 * Adjustments change the balance only: lifetime points and the tier are untouched.
 */
@Service
public class PointAdjustmentService {

    private final MemberRepository memberRepository;
    private final PointLotRepository pointLotRepository;
    private final PointTransactionRepository pointTransactionRepository;
    private final PointExpiryService pointExpiryService;
    private final PointsRules pointsRules;

    public PointAdjustmentService(
            MemberRepository memberRepository,
            PointLotRepository pointLotRepository,
            PointTransactionRepository pointTransactionRepository,
            PointExpiryService pointExpiryService,
            PointsRules pointsRules
    ) {
        this.memberRepository = memberRepository;
        this.pointLotRepository = pointLotRepository;
        this.pointTransactionRepository = pointTransactionRepository;
        this.pointExpiryService = pointExpiryService;
        this.pointsRules = pointsRules;
    }

    @Transactional
    public AdjustPointsResponse adjustPoints(
            Long memberId,
            AdjustPointsRequest request
    ) {
        long points = request.points();

        if (points == 0) {
            throw new BusinessRuleException(
                    "Enter a number of points other than zero"
            );
        }

        // Lock the member so two changes to the same balance cannot overlap
        Member member = memberRepository.findByIdForUpdate(memberId)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Member not found with id: " + memberId
                        )
                );

        // Clear out expired points first, so the balance we compare against is real
        pointExpiryService.expirePointsForMember(memberId);

        LocalDateTime now = LocalDateTime.now();

        if (points > 0) {
            addPoints(member, points, now);
        } else {
            removePoints(member, -points, now);
        }

        PointTransaction transaction = pointTransactionRepository.save(
                new PointTransaction(
                        member,
                        null,
                        null,
                        PointTransactionType.ADJUSTED,
                        points,
                        "Adjustment: " + request.reason().trim()
                )
        );

        return new AdjustPointsResponse(
                transaction.getId(),
                member.getId(),
                member.getFullName(),
                points,
                member.getPointsBalance(),
                member.getTier(),
                transaction.getCreatedAt()
        );
    }

    // Added points get their own lot, so they expire like earned points
    private void addPoints(Member member, long points, LocalDateTime now) {
        member.addAdjustedPoints(points);

        pointLotRepository.save(
                new PointLot(
                        member,
                        null,
                        points,
                        now.plusDays(pointsRules.getExpiryDays())
                )
        );
    }

    // Removed points come out of the lots closest to expiring, like a redemption
    private void removePoints(Member member, long points, LocalDateTime now) {
        List<PointLot> lots = pointLotRepository.findEligibleLotsForUpdate(
                member.getId(),
                now
        );

        long available = 0;

        for (PointLot lot : lots) {
            available = Math.addExact(available, lot.getRemainingPoints());
        }

        if (available < points) {
            throw new BusinessRuleException(
                    "Cannot remove " + points + " points. "
                            + member.getFullName() + " only has "
                            + available + " usable points."
            );
        }

        long left = points;

        for (PointLot lot : lots) {
            if (left == 0) {
                break;
            }

            long taken = Math.min(lot.getRemainingPoints(), left);
            lot.consume(taken);
            left -= taken;
        }

        member.removeAdjustedPoints(points);
    }
}