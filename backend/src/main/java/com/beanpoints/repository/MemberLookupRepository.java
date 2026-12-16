package com.beanpoints.repository;

import com.beanpoints.entity.Member;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public class MemberLookupRepository {

    @PersistenceContext
    private EntityManager entityManager;

    public Optional<Member> findByPhone(String phone) {
        return entityManager.createQuery(
                        "SELECT m FROM Member m WHERE m.phone = :phone",
                        Member.class
                )
                .setParameter("phone", phone)
                .getResultList()
                .stream()
                .findFirst();
    }

    /** Points that expire in (now, until]. Rows: [points, expiresAt], earliest first. */
    public List<Object[]> findExpiringLots(
            Long memberId,
            LocalDateTime now,
            LocalDateTime until
    ) {
        return entityManager.createQuery("""
                SELECT l.remainingPoints, l.expiresAt
                FROM PointLot l
                WHERE l.member.id = :memberId
                  AND l.remainingPoints > 0
                  AND l.expiresAt > :now
                  AND l.expiresAt <= :until
                ORDER BY l.expiresAt ASC
                """, Object[].class)
                .setParameter("memberId", memberId)
                .setParameter("now", now)
                .setParameter("until", until)
                .getResultList();
    }
}