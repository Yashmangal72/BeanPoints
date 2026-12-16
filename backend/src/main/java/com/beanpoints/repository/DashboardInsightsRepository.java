package com.beanpoints.repository;

import com.beanpoints.dto.DashboardInsightsResponse;
import com.beanpoints.entity.MembershipTier;
import com.beanpoints.entity.PointTransactionType;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Repository
public class DashboardInsightsRepository {

    @PersistenceContext
    private EntityManager entityManager;

    /**
     * Total points (and how many members hold them) that expire after
     * {@code now} and up to {@code until}. Already-expired lots are ignored.
     */
    public long[] sumExpiringBetween(LocalDateTime now, LocalDateTime until) {
        Object[] row = entityManager.createQuery("""
                SELECT COALESCE(SUM(l.remainingPoints), 0),
                       COUNT(DISTINCT l.member.id)
                FROM PointLot l
                WHERE l.remainingPoints > 0
                  AND l.expiresAt > :now
                  AND l.expiresAt <= :until
                """, Object[].class)
                .setParameter("now", now)
                .setParameter("until", until)
                .getSingleResult();

        return new long[]{
                ((Number) row[0]).longValue(),
                ((Number) row[1]).longValue()
        };
    }

    /** Members whose points expire first, with their earliest expiry date. */
    public List<DashboardInsightsResponse.ExpiringMember> findSoonestExpiring(
            LocalDateTime now,
            LocalDateTime until,
            int limit
    ) {
        List<Object[]> rows = entityManager.createQuery("""
                SELECT m.id, m.fullName, SUM(l.remainingPoints), MIN(l.expiresAt)
                FROM PointLot l
                JOIN l.member m
                WHERE l.remainingPoints > 0
                  AND l.expiresAt > :now
                  AND l.expiresAt <= :until
                GROUP BY m.id, m.fullName
                ORDER BY MIN(l.expiresAt) ASC, m.id ASC
                """, Object[].class)
                .setParameter("now", now)
                .setParameter("until", until)
                .setMaxResults(limit)
                .getResultList();

        List<DashboardInsightsResponse.ExpiringMember> members = new ArrayList<>();

        for (Object[] row : rows) {
            members.add(new DashboardInsightsResponse.ExpiringMember(
                    (Long) row[0],
                    (String) row[1],
                    ((Number) row[2]).longValue(),
                    (LocalDateTime) row[3]
            ));
        }

        return members;
    }

    /** Members who earned the most points from purchases since {@code since}. */
    public List<DashboardInsightsResponse.TopMember> findTopEarners(
            LocalDateTime since,
            int limit
    ) {
        List<Object[]> rows = entityManager.createQuery("""
                SELECT m.id, m.fullName, m.tier, SUM(t.pointsDelta)
                FROM PointTransaction t
                JOIN t.member m
                JOIN t.purchase pu
                WHERE t.type = :type
                  AND pu.voidedAt IS NULL
                  AND t.createdAt >= :since
                  AND t.description NOT LIKE 'Welcome bonus%'
                GROUP BY m.id, m.fullName, m.tier
                ORDER BY SUM(t.pointsDelta) DESC, m.id ASC
                """, Object[].class)
                .setParameter("type", PointTransactionType.EARNED)
                .setParameter("since", since)
                .setMaxResults(limit)
                .getResultList();

        List<DashboardInsightsResponse.TopMember> members = new ArrayList<>();

        for (Object[] row : rows) {
            members.add(new DashboardInsightsResponse.TopMember(
                    (Long) row[0],
                    (String) row[1],
                    (MembershipTier) row[2],
                    ((Number) row[3]).longValue()
            ));
        }

        return members;
    }
}