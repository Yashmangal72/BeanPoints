package com.beanpoints.repository;

import com.beanpoints.entity.RefreshToken;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Optional;

public interface RefreshTokenRepository extends JpaRepository<RefreshToken, Long> {

    Optional<RefreshToken> findByTokenHash(String tokenHash);

    // Returns 1 if this call revoked the token, 0 if it was already revoked
    @Modifying
    @Transactional
    @Query("update RefreshToken t set t.revokedAt = :now " +
            "where t.id = :id and t.revokedAt is null")
    int revokeIfActive(@Param("id") Long id, @Param("now") LocalDateTime now);

    @Modifying
    @Transactional
    @Query("update RefreshToken t set t.revokedAt = :now " +
            "where t.staffId = :staffId and t.revokedAt is null")
    int revokeAllForStaff(
            @Param("staffId") Long staffId,
            @Param("now") LocalDateTime now
    );

    @Modifying
    @Transactional
    @Query("delete from RefreshToken t where t.expiresAt < :cutoff")
    int deleteExpired(@Param("cutoff") LocalDateTime cutoff);
}