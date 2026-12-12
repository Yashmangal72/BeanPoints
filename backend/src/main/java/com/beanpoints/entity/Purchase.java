package com.beanpoints.entity;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(
        name = "purchases",
        indexes = {
                @Index(
                        name = "idx_purchase_member_created",
                        columnList = "member_id, created_at"
                )
        }
)
public class Purchase {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "member_id", nullable = false)
    private Member member;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    @Column(nullable = false)
    private long pointsEarned;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    protected Purchase() {
    }

    public Purchase(Member member, BigDecimal amount, long pointsEarned) {
        this.member = member;
        this.amount = amount;
        this.pointsEarned = pointsEarned;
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

    public BigDecimal getAmount() {
        return amount;
    }

    public long getPointsEarned() {
        return pointsEarned;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}