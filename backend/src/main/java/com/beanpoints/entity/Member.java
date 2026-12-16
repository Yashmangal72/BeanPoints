package com.beanpoints.entity;

import jakarta.persistence.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(
        name = "members",
        indexes = {
                @Index(name = "idx_member_phone", columnList = "phone"),
                @Index(name = "idx_member_email", columnList = "email")
        }
)
public class Member {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String fullName;

    @Column(nullable = false, unique = true, length = 15)
    private String phone;

    @Column(unique = true, length = 150)
    private String email;

    private LocalDate dateOfBirth;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private MembershipTier tier = MembershipTier.BRONZE;

    @Column(nullable = false)
    private long pointsBalance = 0;

    @Column(nullable = false)
    private long lifetimePoints = 0;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(nullable = false)
    private LocalDateTime updatedAt;

    public Member() {
    }

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public void updateProfile(
            String fullName,
            String phone,
            String email,
            LocalDate dateOfBirth
    ) {
        this.fullName = fullName;
        this.phone = phone;
        this.email = email;
        this.dateOfBirth = dateOfBirth;
    }

    public void addEarnedPoints(long points) {
        if (points < 0) {
            throw new IllegalArgumentException(
                    "Earned points cannot be negative"
            );
        }

        pointsBalance = Math.addExact(pointsBalance, points);
        lifetimePoints = Math.addExact(lifetimePoints, points);
    }

    public void upgradeTier(MembershipTier newTier) {
        if (newTier == null) {
            throw new IllegalArgumentException(
                    "Membership tier cannot be null"
            );
        }

        if (newTier.ordinal() > tier.ordinal()) {
            tier = newTier;
        }
    }

    public void spendPoints(long points) {
        if (points <= 0 || points > pointsBalance) {
            throw new IllegalArgumentException(
                    "Invalid number of points to spend"
            );
        }

        pointsBalance -= points;
    }

    // Manual corrections change the balance only: lifetime points and tier stay as they are
    public void addAdjustedPoints(long points) {
        if (points <= 0) {
            throw new IllegalArgumentException(
                    "Adjustment must be a positive number of points"
            );
        }

        pointsBalance = Math.addExact(pointsBalance, points);
    }

    public void removeAdjustedPoints(long points) {
        if (points <= 0 || points > pointsBalance) {
            throw new IllegalArgumentException(
                    "Invalid number of points to remove"
            );
        }

        pointsBalance -= points;
    }

    /**
     * Takes back a voided purchase: the unspent part comes off the balance and
     * the whole purchase comes off lifetime points. The tier is never lowered.
     */
    public void reverseVoidedPurchase(long removedFromBalance, long purchasePoints) {
        if (removedFromBalance < 0
                || removedFromBalance > pointsBalance
                || purchasePoints < 0) {
            throw new IllegalArgumentException(
                    "Invalid points for a voided purchase"
            );
        }

        pointsBalance -= removedFromBalance;
        lifetimePoints = Math.max(0, lifetimePoints - purchasePoints);
    }

    public void removeExpiredPoints(long points) {
        if (points < 0 || points > pointsBalance) {
            throw new IllegalArgumentException(
                    "Invalid number of expired points"
            );
        }

        pointsBalance -= points;
    }

    public Long getId() {
        return id;
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public LocalDate getDateOfBirth() {
        return dateOfBirth;
    }

    public void setDateOfBirth(LocalDate dateOfBirth) {
        this.dateOfBirth = dateOfBirth;
    }

    public MembershipTier getTier() {
        return tier;
    }

    public long getPointsBalance() {
        return pointsBalance;
    }

    public long getLifetimePoints() {
        return lifetimePoints;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}