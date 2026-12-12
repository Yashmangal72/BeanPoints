package com.beanpoints.entity;

import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "staff_invites")
public class InviteCode {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // SHA-256 of the normalized code; the code itself is never stored
    @Column(nullable = false, unique = true, length = 64)
    private String codeHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private StaffRole role;

    @Column(nullable = false)
    private LocalDateTime expiresAt;

    @Column(nullable = false)
    private Long createdById;

    private LocalDateTime usedAt;

    private Long usedById;

    private LocalDateTime revokedAt;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    public InviteCode() {
    }

    public InviteCode(
            String codeHash,
            StaffRole role,
            LocalDateTime expiresAt,
            Long createdById
    ) {
        this.codeHash = codeHash;
        this.role = role;
        this.expiresAt = expiresAt;
        this.createdById = createdById;
    }

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }

    public boolean isUsable(LocalDateTime now) {
        return revokedAt == null && usedAt == null && expiresAt.isAfter(now);
    }

    public String getStatus(LocalDateTime now) {
        if (revokedAt != null) {
            return "REVOKED";
        }
        if (usedAt != null) {
            return "USED";
        }
        if (!expiresAt.isAfter(now)) {
            return "EXPIRED";
        }
        return "ACTIVE";
    }

    public Long getId() {
        return id;
    }

    public StaffRole getRole() {
        return role;
    }

    public LocalDateTime getExpiresAt() {
        return expiresAt;
    }

    public Long getCreatedById() {
        return createdById;
    }

    public LocalDateTime getUsedAt() {
        return usedAt;
    }

    public Long getUsedById() {
        return usedById;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}