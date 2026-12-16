package com.beanpoints.repository;

import com.beanpoints.entity.Purchase;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public interface PurchaseRepository
        extends JpaRepository<Purchase, Long> {

    Page<Purchase> findByMember_Id(Long memberId, Pageable pageable);

    // Voided purchases do not count towards a member's totals
    @Query("SELECT COUNT(p) FROM Purchase p WHERE p.member.id = :memberId AND p.voidedAt IS NULL")
    long countByMember_Id(@Param("memberId") Long memberId);

    // SUM / MAX return null when the member has no purchases yet
    @Query("SELECT SUM(p.amount) FROM Purchase p WHERE p.member.id = :memberId AND p.voidedAt IS NULL")
    BigDecimal sumAmountByMemberId(@Param("memberId") Long memberId);

    @Query("SELECT MAX(p.createdAt) FROM Purchase p WHERE p.member.id = :memberId AND p.voidedAt IS NULL")
    LocalDateTime findLastPurchaseAt(@Param("memberId") Long memberId);
}