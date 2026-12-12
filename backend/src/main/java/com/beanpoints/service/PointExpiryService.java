package com.beanpoints.service;

import com.beanpoints.entity.Member;
import com.beanpoints.entity.PointLot;
import com.beanpoints.entity.PointTransaction;
import com.beanpoints.entity.PointTransactionType;
import com.beanpoints.repository.MemberRepository;
import com.beanpoints.repository.PointLotRepository;
import com.beanpoints.repository.PointTransactionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class PointExpiryService {

    private final MemberRepository memberRepository;
    private final PointLotRepository pointLotRepository;
    private final PointTransactionRepository pointTransactionRepository;

    public PointExpiryService(
            MemberRepository memberRepository,
            PointLotRepository pointLotRepository,
            PointTransactionRepository pointTransactionRepository
    ) {
        this.memberRepository = memberRepository;
        this.pointLotRepository = pointLotRepository;
        this.pointTransactionRepository = pointTransactionRepository;
    }

    @Transactional
    public long expirePointsForMember(Long memberId) {
        Member member = memberRepository.findByIdForUpdate(memberId)
                .orElse(null);

        if (member == null) {
            return 0;
        }

        LocalDateTime now = LocalDateTime.now();

        List<PointLot> expiredLots =
                pointLotRepository.findExpiredLotsForUpdate(
                        memberId,
                        now
                );

        long totalExpired = 0;

        for (PointLot lot : expiredLots) {
            long remaining = lot.getRemainingPoints();

            if (remaining <= 0) {
                continue;
            }

            lot.expire();

            totalExpired = Math.addExact(totalExpired, remaining);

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

        if (totalExpired > 0) {
            member.removeExpiredPoints(totalExpired);
        }

        return totalExpired;
    }
}