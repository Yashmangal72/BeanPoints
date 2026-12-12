package com.beanpoints.entity;

import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(
        name = "redemptions",
        indexes = {
                @Index(
                        name = "idx_redemption_member_created",
                        columnList = "member_id, created_at"
                )
        }
)
public class Redemption {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "member_id", nullable = false)
    private Member member;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "reward_id", nullable = false)
    private Reward reward;

    @Column(nullable = false)
    private long pointsSpent;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    protected Redemption() {
    }

    public Redemption(Member member, Reward reward, long pointsSpent) {
        this.member = member;
        this.reward = reward;
        this.pointsSpent = pointsSpent;
    }

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public Member getMember() {
        return member;
    }

    public Reward getReward() {
        return reward;
    }

    public long getPointsSpent() {
        return pointsSpent;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}