package com.beanpoints.repository;

import com.beanpoints.entity.MembershipTier;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Repository
public class NotificationRepository {

    private static final int MAX_ROWS = 50;

    @PersistenceContext
    private EntityManager entityManager;

    /** Members whose birthday (month and day) is {@code date}. Rows: [id, fullName]. */
    public List<Object[]> findBirthdays(LocalDate date) {
        return entityManager.createQuery("""
                SELECT m.id, m.fullName
                FROM Member m
                WHERE m.dateOfBirth IS NOT NULL
                  AND EXTRACT(MONTH FROM m.dateOfBirth) = :month
                  AND EXTRACT(DAY FROM m.dateOfBirth) = :day
                ORDER BY m.fullName ASC, m.id ASC
                """, Object[].class)
                .setParameter("month", date.getMonthValue())
                .setParameter("day", date.getDayOfMonth())
                .setMaxResults(MAX_ROWS)
                .getResultList();
    }

    /**
     * Members of {@code tier} whose lifetime points are in [from, to), that
     * is, just short of the next tier. Rows: [id, fullName, lifetimePoints].
     */
    public List<Object[]> findNearNextTier(
            MembershipTier tier,
            long from,
            long to,
            int limit
    ) {
        if (to <= from) {
            return new ArrayList<>();
        }

        return entityManager.createQuery("""
                SELECT m.id, m.fullName, m.lifetimePoints
                FROM Member m
                WHERE m.tier = :tier
                  AND m.lifetimePoints >= :from
                  AND m.lifetimePoints < :to
                ORDER BY m.lifetimePoints DESC, m.id ASC
                """, Object[].class)
                .setParameter("tier", tier)
                .setParameter("from", from)
                .setParameter("to", to)
                .setMaxResults(limit)
                .getResultList();
    }
}