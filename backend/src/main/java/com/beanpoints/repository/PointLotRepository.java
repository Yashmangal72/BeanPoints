package com.beanpoints.repository;

import com.beanpoints.entity.PointLot;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface PointLotRepository
        extends JpaRepository<PointLot, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT lot
            FROM PointLot lot
            WHERE lot.member.id = :memberId
              AND lot.remainingPoints > 0
              AND lot.expiresAt > :now
            ORDER BY lot.expiresAt ASC, lot.id ASC
            """)
    List<PointLot> findEligibleLotsForUpdate(
            @Param("memberId") Long memberId,
            @Param("now") LocalDateTime now
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT lot
            FROM PointLot lot
            WHERE lot.member.id = :memberId
              AND lot.remainingPoints > 0
              AND lot.expiresAt <= :now
            ORDER BY lot.expiresAt ASC, lot.id ASC
            """)
    List<PointLot> findExpiredLotsForUpdate(
            @Param("memberId") Long memberId,
            @Param("now") LocalDateTime now
    );

    @Query("""
            SELECT DISTINCT lot.member.id
            FROM PointLot lot
            WHERE lot.remainingPoints > 0
              AND lot.expiresAt <= :now
            """)
    List<Long> findMemberIdsWithExpiredLots(
            @Param("now") LocalDateTime now
    );
}