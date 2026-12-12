package com.beanpoints.repository;

import com.beanpoints.entity.PointTransaction;
import com.beanpoints.entity.PointTransactionType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;

public interface PointTransactionRepository
        extends JpaRepository<PointTransaction, Long> {

    Page<PointTransaction> findByMember_IdOrderByCreatedAtDesc(
            Long memberId,
            Pageable pageable
    );

    @Query(
            value = """
                    SELECT t FROM PointTransaction t
                    JOIN FETCH t.member m
                    WHERE (:allTypes = true OR t.type = :type)
                      AND (:descriptionMode = 0
                           OR (:descriptionMode = 1
                               AND t.description LIKE 'Welcome bonus%')
                           OR (:descriptionMode = 2
                               AND t.description NOT LIKE 'Welcome bonus%'))
                      AND (LOWER(m.fullName) LIKE LOWER(CONCAT('%', :search, '%'))
                           OR m.phone LIKE CONCAT('%', :search, '%'))
                      AND t.createdAt >= :from
                      AND t.createdAt < :to
                    """,
            countQuery = """
                    SELECT COUNT(t) FROM PointTransaction t
                    JOIN t.member m
                    WHERE (:allTypes = true OR t.type = :type)
                      AND (:descriptionMode = 0
                           OR (:descriptionMode = 1
                               AND t.description LIKE 'Welcome bonus%')
                           OR (:descriptionMode = 2
                               AND t.description NOT LIKE 'Welcome bonus%'))
                      AND (LOWER(m.fullName) LIKE LOWER(CONCAT('%', :search, '%'))
                           OR m.phone LIKE CONCAT('%', :search, '%'))
                      AND t.createdAt >= :from
                      AND t.createdAt < :to
                    """
    )
    Page<PointTransaction> searchLedger(
            @Param("allTypes") boolean allTypes,
            @Param("type") PointTransactionType type,
            @Param("descriptionMode") int descriptionMode,
            @Param("search") String search,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to,
            Pageable pageable
    );
}