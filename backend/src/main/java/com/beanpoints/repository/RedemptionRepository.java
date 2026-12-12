package com.beanpoints.repository;

import com.beanpoints.entity.Redemption;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RedemptionRepository
        extends JpaRepository<Redemption, Long> {

    @Query(
            value = """
                    SELECT r FROM Redemption r
                    JOIN FETCH r.reward
                    WHERE r.member.id = :memberId
                    """,
            countQuery = """
                    SELECT COUNT(r) FROM Redemption r
                    WHERE r.member.id = :memberId
                    """
    )
    Page<Redemption> findByMemberIdWithReward(
            @Param("memberId") Long memberId,
            Pageable pageable
    );

    @Query(
            value = """
                    SELECT r FROM Redemption r
                    JOIN FETCH r.member
                    JOIN FETCH r.reward
                    """,
            countQuery = "SELECT COUNT(r) FROM Redemption r"
    )
    Page<Redemption> findAllWithMemberAndReward(Pageable pageable);

    long countByMember_Id(Long memberId);

    long countByReward_Id(Long rewardId);

    @Query("SELECT SUM(r.pointsSpent) FROM Redemption r WHERE r.member.id = :memberId")
    Long sumPointsSpentByMemberId(@Param("memberId") Long memberId);
}