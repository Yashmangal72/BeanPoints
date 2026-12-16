package com.beanpoints.repository;

import com.beanpoints.dto.PointsActivityResponse;
import com.beanpoints.dto.RecentActivityResponse;
import com.beanpoints.dto.TopRewardResponse;
import com.beanpoints.entity.MembershipTier;
import com.beanpoints.entity.PointTransactionType;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.sql.Date;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Repository
public class DashboardRepository {

    @PersistenceContext
    private EntityManager entityManager;

    // ------------------------------------------------------------
    // All-time figures
    // ------------------------------------------------------------

    public long countMembers() {
        return entityManager.createQuery(
                "SELECT COUNT(m) FROM Member m",
                Long.class
        ).getSingleResult();
    }

    public long countPurchases() {
        return entityManager.createQuery(
                "SELECT COUNT(p) FROM Purchase p WHERE p.voidedAt IS NULL",
                Long.class
        ).getSingleResult();
    }

    public long countRedemptions() {
        return entityManager.createQuery(
                "SELECT COUNT(r) FROM Redemption r",
                Long.class
        ).getSingleResult();
    }

    public BigDecimal calculateRevenue() {
        BigDecimal revenue = entityManager.createQuery(
                "SELECT SUM(p.amount) FROM Purchase p WHERE p.voidedAt IS NULL",
                BigDecimal.class
        ).getSingleResult();

        return revenue != null ? revenue : BigDecimal.ZERO;
    }

    public long calculatePointsIssued() {
        Long points = entityManager.createQuery("""
                SELECT COALESCE(SUM(t.pointsDelta), 0)
                FROM PointTransaction t
                WHERE t.type = :type
                """, Long.class)
                .setParameter("type", PointTransactionType.EARNED)
                .getSingleResult();

        return points != null ? points : 0L;
    }

    public long calculatePointsRedeemed() {
        Long points = entityManager.createQuery("""
                SELECT COALESCE(SUM(-t.pointsDelta), 0)
                FROM PointTransaction t
                WHERE t.type = :type
                """, Long.class)
                .setParameter("type", PointTransactionType.REDEEMED)
                .getSingleResult();

        return points != null ? points : 0L;
    }

    public long calculatePointsExpired() {
        Long points = entityManager.createQuery("""
                SELECT COALESCE(SUM(-t.pointsDelta), 0)
                FROM PointTransaction t
                WHERE t.type = :type
                """, Long.class)
                .setParameter("type", PointTransactionType.EXPIRED)
                .getSingleResult();

        return points != null ? points : 0L;
    }

    public long calculateOutstandingPoints() {
        Long points = entityManager.createQuery("""
                SELECT COALESCE(SUM(m.pointsBalance), 0)
                FROM Member m
                """, Long.class)
                .getSingleResult();

        return points != null ? points : 0L;
    }

    public Map<String, Long> getTierDistribution() {
        Map<String, Long> distribution = new LinkedHashMap<>();

        for (MembershipTier tier : MembershipTier.values()) {
            distribution.put(tier.name(), 0L);
        }

        List<Object[]> results = entityManager.createQuery("""
                SELECT m.tier, COUNT(m)
                FROM Member m
                GROUP BY m.tier
                """, Object[].class)
                .getResultList();

        for (Object[] result : results) {
            MembershipTier tier = (MembershipTier) result[0];
            Long count = (Long) result[1];

            distribution.put(tier.name(), count);
        }

        return distribution;
    }

    // ------------------------------------------------------------
    // Figures since a start time (for the "last N days" filter)
    // ------------------------------------------------------------

    public long countMembersSince(LocalDateTime since) {
        return entityManager.createQuery(
                "SELECT COUNT(m) FROM Member m WHERE m.createdAt >= :since",
                Long.class
        ).setParameter("since", since).getSingleResult();
    }

    public long countPurchasesSince(LocalDateTime since) {
        return entityManager.createQuery(
                "SELECT COUNT(p) FROM Purchase p WHERE p.createdAt >= :since AND p.voidedAt IS NULL",
                Long.class
        ).setParameter("since", since).getSingleResult();
    }

    public long countRedemptionsSince(LocalDateTime since) {
        return entityManager.createQuery(
                "SELECT COUNT(r) FROM Redemption r WHERE r.createdAt >= :since",
                Long.class
        ).setParameter("since", since).getSingleResult();
    }

    public BigDecimal calculateRevenueSince(LocalDateTime since) {
        BigDecimal revenue = entityManager.createQuery(
                "SELECT SUM(p.amount) FROM Purchase p WHERE p.createdAt >= :since AND p.voidedAt IS NULL",
                BigDecimal.class
        ).setParameter("since", since).getSingleResult();

        return revenue != null ? revenue : BigDecimal.ZERO;
    }

    public long calculatePointsIssuedSince(LocalDateTime since) {
        Long points = entityManager.createQuery("""
                SELECT COALESCE(SUM(t.pointsDelta), 0)
                FROM PointTransaction t
                WHERE t.type = :type AND t.createdAt >= :since
                """, Long.class)
                .setParameter("type", PointTransactionType.EARNED)
                .setParameter("since", since)
                .getSingleResult();

        return points != null ? points : 0L;
    }

    public long calculatePointsRedeemedSince(LocalDateTime since) {
        Long points = entityManager.createQuery("""
                SELECT COALESCE(SUM(-t.pointsDelta), 0)
                FROM PointTransaction t
                WHERE t.type = :type AND t.createdAt >= :since
                """, Long.class)
                .setParameter("type", PointTransactionType.REDEEMED)
                .setParameter("since", since)
                .getSingleResult();

        return points != null ? points : 0L;
    }

    // ------------------------------------------------------------
    // Lists
    // ------------------------------------------------------------

    public List<RecentActivityResponse> getRecentActivity(int limit) {
        List<Object[]> rows = entityManager.createQuery("""
                SELECT t.id, m.id, m.fullName, t.type,
                       t.pointsDelta, t.description, t.createdAt
                FROM PointTransaction t
                JOIN t.member m
                ORDER BY t.createdAt DESC, t.id DESC
                """, Object[].class)
                .setMaxResults(limit)
                .getResultList();

        List<RecentActivityResponse> activity = new ArrayList<>();

        for (Object[] row : rows) {
            activity.add(new RecentActivityResponse(
                    (Long) row[0],
                    (Long) row[1],
                    (String) row[2],
                    ((PointTransactionType) row[3]).name(),
                    ((Number) row[4]).longValue(),
                    (String) row[5],
                    (LocalDateTime) row[6]
            ));
        }

        return activity;
    }

    public List<TopRewardResponse> getTopRewards(LocalDateTime since, int limit) {
        List<Object[]> rows = entityManager.createQuery("""
                SELECT rw.id, rw.name, rw.pointsCost, COUNT(r)
                FROM Redemption r
                JOIN r.reward rw
                WHERE r.createdAt >= :since
                GROUP BY rw.id, rw.name, rw.pointsCost
                ORDER BY COUNT(r) DESC, rw.name ASC
                """, Object[].class)
                .setParameter("since", since)
                .setMaxResults(limit)
                .getResultList();

        List<TopRewardResponse> rewards = new ArrayList<>();

        for (Object[] row : rows) {
            rewards.add(new TopRewardResponse(
                    (Long) row[0],
                    (String) row[1],
                    ((Number) row[2]).longValue(),
                    ((Number) row[3]).longValue()
            ));
        }

        return rewards;
    }

    /**
     * One entry per day for the last {@code days} days (today included).
     * Days with no activity are returned with zeros so charts have no gaps.
     */
    public List<PointsActivityResponse> getPointsActivity(int days) {
        if (days < 1) {
            throw new IllegalArgumentException(
                    "The number of days must be at least 1."
            );
        }

        LocalDate startDate = LocalDate.now().minusDays(days - 1L);

        String sql = """
                SELECT
                    DATE(t.created_at) AS activity_date,
                    COALESCE(SUM(CASE WHEN t.type = 'EARNED'
                                      THEN t.points_delta ELSE 0 END), 0) AS earned,
                    COALESCE(SUM(CASE WHEN t.type = 'REDEEMED'
                                      THEN -t.points_delta ELSE 0 END), 0) AS redeemed
                FROM point_transactions t
                WHERE t.created_at >= :startDate
                GROUP BY DATE(t.created_at)
                ORDER BY DATE(t.created_at)
                """;

        @SuppressWarnings("unchecked")
        List<Object[]> rows = entityManager
                .createNativeQuery(sql)
                .setParameter("startDate", Date.valueOf(startDate))
                .getResultList();

        Map<LocalDate, long[]> byDate = new HashMap<>();

        for (Object[] row : rows) {
            LocalDate date = row[0] instanceof LocalDate localDate
                    ? localDate
                    : ((Date) row[0]).toLocalDate();

            byDate.put(date, new long[]{
                    ((Number) row[1]).longValue(),
                    ((Number) row[2]).longValue()
            });
        }

        List<PointsActivityResponse> result = new ArrayList<>();

        for (int i = 0; i < days; i++) {
            LocalDate date = startDate.plusDays(i);
            long[] values = byDate.getOrDefault(date, new long[]{0L, 0L});

            result.add(new PointsActivityResponse(date, values[0], values[1]));
        }

        return result;
    }
}