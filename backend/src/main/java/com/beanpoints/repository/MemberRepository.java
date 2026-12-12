package com.beanpoints.repository;

import com.beanpoints.entity.Member;
import com.beanpoints.entity.MembershipTier;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface MemberRepository extends JpaRepository<Member, Long> {

    boolean existsByPhone(String phone);

    boolean existsByEmail(String email);

    boolean existsByPhoneAndIdNot(String phone, Long id);

    boolean existsByEmailAndIdNot(String email, Long id);

    Page<Member> findByFullNameContainingIgnoreCaseOrPhoneContaining(
            String fullName,
            String phone,
            Pageable pageable
    );

    /**
     * Members page: optional tier filter + search over name, phone and email.
     * <p>
     * No null parameters on purpose: pass search = "" to match everyone, and
     * allTiers = true (with any tier value) to ignore the tier filter.
     */
    @Query("""
            SELECT m FROM Member m
            WHERE (:allTiers = true OR m.tier = :tier)
              AND (LOWER(m.fullName) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR m.phone LIKE CONCAT('%', :search, '%')
                   OR LOWER(m.email) LIKE LOWER(CONCAT('%', :search, '%')))
            """)
    Page<Member> search(
            @Param("search") String search,
            @Param("tier") MembershipTier tier,
            @Param("allTiers") boolean allTiers,
            Pageable pageable
    );

    // Rows look like [MembershipTier, Long]
    @Query("SELECT m.tier, COUNT(m) FROM Member m GROUP BY m.tier")
    List<Object[]> countByTier();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT m FROM Member m WHERE m.id = :id")
    Optional<Member> findByIdForUpdate(@Param("id") Long id);
}