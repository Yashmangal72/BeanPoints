package com.beanpoints.entity;

import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(
        name = "point_lots",
        indexes = {
                @Index(
                        name = "idx_point_lot_expiry",
                        columnList = "member_id, expires_at"
                )
        }
)
public class PointLot {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "member_id", nullable = false)
    private Member member;

    // Empty for lots that do not come from a purchase (the welcome bonus)
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "purchase_id")
    private Purchase purchase;

    @Column(nullable = false)
    private long originalPoints;

    @Column(nullable = false)
    private long remainingPoints;

    @Column(nullable = false)
    private LocalDateTime expiresAt;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    protected PointLot() {
    }

    public PointLot(
            Member member,
            Purchase purchase,
            long points,
            LocalDateTime expiresAt
    ) {
        if (points <= 0) {
            throw new IllegalArgumentException(
                    "A point lot must contain positive points"
            );
        }

        this.member = member;
        this.purchase = purchase;
        this.originalPoints = points;
        this.remainingPoints = points;
        this.expiresAt = expiresAt;
    }

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }

    public void consume(long points) {
        if (points <= 0 || points > remainingPoints) {
            throw new IllegalArgumentException(
                    "Invalid number of points to consume"
            );
        }

        remainingPoints -= points;
    }

    public void expire() {
        remainingPoints = 0;
    }

    public Long getId() {
        return id;
    }

    public Member getMember() {
        return member;
    }

    public Purchase getPurchase() {
        return purchase;
    }

    public long getOriginalPoints() {
        return originalPoints;
    }

    public long getRemainingPoints() {
        return remainingPoints;
    }

    public LocalDateTime getExpiresAt() {
        return expiresAt;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}