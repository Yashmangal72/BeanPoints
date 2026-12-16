package com.beanpoints.service;

import com.beanpoints.dto.VoidPurchasePreviewResponse;
import com.beanpoints.dto.VoidPurchaseRequest;
import com.beanpoints.dto.VoidPurchaseResponse;
import com.beanpoints.entity.Member;
import com.beanpoints.entity.PointLot;
import com.beanpoints.entity.PointTransaction;
import com.beanpoints.entity.PointTransactionType;
import com.beanpoints.entity.Purchase;
import com.beanpoints.exception.BusinessRuleException;
import com.beanpoints.exception.ResourceNotFoundException;
import com.beanpoints.repository.MemberRepository;
import com.beanpoints.repository.PointTransactionRepository;
import com.beanpoints.repository.PurchaseVoidRepository;
import com.beanpoints.security.AuthenticatedStaff;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

/**
 * Cancels a purchase (a wrong amount, a mistake at the till).
 * <p>
 * Only the points from this purchase that are still unspent are taken back,
 * so a balance can never go negative. Points the member already spent stay
 * spent. The purchase is kept and marked as voided, never deleted.
 */
@Service
public class PurchaseVoidService {

    private final PurchaseVoidRepository purchaseVoidRepository;
    private final MemberRepository memberRepository;
    private final PointTransactionRepository pointTransactionRepository;
    private final PointExpiryService pointExpiryService;

    public PurchaseVoidService(
            PurchaseVoidRepository purchaseVoidRepository,
            MemberRepository memberRepository,
            PointTransactionRepository pointTransactionRepository,
            PointExpiryService pointExpiryService
    ) {
        this.purchaseVoidRepository = purchaseVoidRepository;
        this.memberRepository = memberRepository;
        this.pointTransactionRepository = pointTransactionRepository;
        this.pointExpiryService = pointExpiryService;
    }

    /** What a void would do right now (nothing is changed, nothing is locked). */
    @Transactional(readOnly = true)
    public VoidPurchasePreviewResponse preview(Long purchaseId) {
        Purchase purchase = purchaseVoidRepository.findPurchase(purchaseId)
                .orElseThrow(() -> notFound(purchaseId));

        long removable = 0;

        if (!purchase.isVoided()) {
            PointLot lot = purchaseVoidRepository.findLot(purchaseId)
                    .orElse(null);

            // Points past their expiry date are as good as gone already
            if (lot != null && lot.getExpiresAt().isAfter(LocalDateTime.now())) {
                removable = lot.getRemainingPoints();
            }
        }

        return new VoidPurchasePreviewResponse(
                purchase.getId(),
                purchase.getMember().getFullName(),
                purchase.getAmount(),
                purchase.getPointsEarned(),
                removable,
                purchase.getPointsEarned() - removable,
                purchase.isVoided()
        );
    }

    @Transactional
    public VoidPurchaseResponse voidPurchase(
            Long purchaseId,
            VoidPurchaseRequest request,
            AuthenticatedStaff staff
    ) {
        // Lock order: purchase, then member, then the lot
        Purchase purchase = purchaseVoidRepository.findPurchaseForUpdate(purchaseId)
                .orElseThrow(() -> notFound(purchaseId));

        if (purchase.isVoided()) {
            throw new BusinessRuleException("This purchase is already voided");
        }

        Member member = memberRepository
                .findByIdForUpdate(purchase.getMember().getId())
                .orElseThrow(() ->
                        new ResourceNotFoundException("Member not found")
                );

        // Settle expired points first so the lot below is up to date
        pointExpiryService.expirePointsForMember(member.getId());

        long removed = purchaseVoidRepository.findLotForUpdate(purchaseId)
                .map(lot -> takeBackUnspentPoints(lot))
                .orElse(0L);

        long alreadyUsed = purchase.getPointsEarned() - removed;
        member.reverseVoidedPurchase(removed, purchase.getPointsEarned());

        LocalDateTime now = LocalDateTime.now();
        String reason = request.reason().trim();
        purchase.markVoided(reason, staff.fullName(), now);

        String receipt = "P-" + String.format("%06d", purchase.getId());
        String description = "Voided purchase " + receipt + ": " + reason
                + (alreadyUsed > 0
                ? " (" + alreadyUsed + " points were already used)"
                : "");

        pointTransactionRepository.save(
                new PointTransaction(
                        member,
                        purchase,
                        PointTransactionType.ADJUSTED,
                        -removed,
                        description
                )
        );

        return new VoidPurchaseResponse(
                purchase.getId(),
                member.getId(),
                member.getFullName(),
                removed,
                alreadyUsed,
                member.getPointsBalance(),
                now
        );
    }

    // Empties the lot and returns how many points came out of it
    private long takeBackUnspentPoints(PointLot lot) {
        long left = lot.getRemainingPoints();

        if (left > 0) {
            lot.consume(left);
        }

        return left;
    }

    private ResourceNotFoundException notFound(Long purchaseId) {
        return new ResourceNotFoundException(
                "Purchase not found with id: " + purchaseId
        );
    }
}