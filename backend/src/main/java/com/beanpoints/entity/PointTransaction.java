package com.beanpoints.entity;

import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(
        name = "point_transactions",
        indexes = {
                @Index(
                        name = "idx_point_tx_member_created",
                        columnList = "member_id, created_at"
                )
        }
)
public class PointTransaction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "member_id", nullable = false)
    private Member member;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "purchase_id")
    private Purchase purchase;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "redemption_id")
    private Redemption redemption;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private PointTransactionType type;

    @Column(nullable = false)
    private long pointsDelta;

    @Column(nullable = false, length = 255)
    private String description;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    protected PointTransaction() {
    }

    public PointTransaction(
            Member member,
            Purchase purchase,
            PointTransactionType type,
            long pointsDelta,
            String description
    ) {
        this.member = member;
        this.purchase = purchase;
        this.type = type;
        this.pointsDelta = pointsDelta;
        this.description = description;
    }

    public PointTransaction(
            Member member,
            Redemption redemption,
            PointTransactionType type,
            long pointsDelta,
            String description
    ) {
        this.member = member;
        this.redemption = redemption;
        this.type = type;
        this.pointsDelta = pointsDelta;
        this.description = description;
    }

    public PointTransaction(
            Member member,
            Purchase purchase,
            Redemption redemption,
            PointTransactionType type,
            long pointsDelta,
            String description
    ) {
        this.member = member;
        this.purchase = purchase;
        this.redemption = redemption;
        this.type = type;
        this.pointsDelta = pointsDelta;
        this.description = description;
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

    public Purchase getPurchase() {
        return purchase;
    }

    public Redemption getRedemption() {
        return redemption;
    }

    public PointTransactionType getType() {
        return type;
    }

    public long getPointsDelta() {
        return pointsDelta;
    }

    public String getDescription() {
        return description;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}