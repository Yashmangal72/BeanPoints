package com.beanpoints.repository;

import com.beanpoints.entity.InviteCode;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface InviteCodeRepository extends JpaRepository<InviteCode, Long> {

    Optional<InviteCode> findByCodeHash(String codeHash);

    List<InviteCode> findAllByOrderByCreatedAtDesc();

    // Atomic: returns 1 only if this call was the one that used the invite
    @Modifying
    @Transactional
    @Query("update InviteCode i set i.usedAt = :now, i.usedById = :staffId " +
            "where i.id = :id and i.usedAt is null " +
            "and i.revokedAt is null and i.expiresAt > :now")
    int consume(
            @Param("id") Long id,
            @Param("staffId") Long staffId,
            @Param("now") LocalDateTime now
    );

    @Modifying
    @Transactional
    @Query("update InviteCode i set i.revokedAt = :now " +
            "where i.id = :id and i.usedAt is null and i.revokedAt is null")
    int revoke(@Param("id") Long id, @Param("now") LocalDateTime now);
}