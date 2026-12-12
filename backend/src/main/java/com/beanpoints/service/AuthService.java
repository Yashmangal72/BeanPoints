package com.beanpoints.service;

import com.beanpoints.dto.AuthResponse;
import com.beanpoints.dto.StaffProfileResponse;
import com.beanpoints.entity.RefreshToken;
import com.beanpoints.entity.StaffAccount;
import com.beanpoints.exception.UnauthorizedException;
import com.beanpoints.repository.RefreshTokenRepository;
import com.beanpoints.repository.StaffAccountRepository;
import com.beanpoints.security.JwtService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Locale;

@Service
public class AuthService {

    private static final int MAX_FAILED_ATTEMPTS = 5;
    private static final int LOCK_MINUTES = 15;
    private static final long REUSE_GRACE_SECONDS = 10;

    private final StaffAccountRepository staffRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final long refreshTokenDays;
    private final String dummyHash;
    private final SecureRandom secureRandom = new SecureRandom();

    public AuthService(
            StaffAccountRepository staffRepository,
            RefreshTokenRepository refreshTokenRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            @Value("${beanpoints.jwt.refresh-token-days}") long refreshTokenDays
    ) {
        this.staffRepository = staffRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.refreshTokenDays = refreshTokenDays;
        // Used so "unknown email" takes as long as "wrong password"
        this.dummyHash = passwordEncoder.encode("not-a-real-password");
    }

    public record AuthResult(AuthResponse auth, String refreshToken) {
    }

    public AuthResult login(String email, String password) {
        String normalizedEmail = email.trim().toLowerCase(Locale.ROOT);
        StaffAccount staff =
                staffRepository.findByEmailIgnoreCase(normalizedEmail).orElse(null);

        if (staff == null) {
            passwordEncoder.matches(password, dummyHash);
            throw invalidCredentials();
        }

        LocalDateTime now = LocalDateTime.now();

        if (staff.isLocked(now)) {
            throw new UnauthorizedException(
                    "Too many failed attempts. Try again in a few minutes."
            );
        }

        if (!passwordEncoder.matches(password, staff.getPasswordHash())) {
            staff.registerFailedLogin(now, MAX_FAILED_ATTEMPTS, LOCK_MINUTES);
            staffRepository.save(staff);
            throw invalidCredentials();
        }

        if (!staff.isActive()) {
            throw new UnauthorizedException(
                    "This account has been deactivated. Contact the owner."
            );
        }

        staff.registerSuccessfulLogin(now);
        staffRepository.save(staff);

        return issueTokens(staff);
    }

    public AuthResult refresh(String rawRefreshToken) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            throw sessionExpired();
        }

        RefreshToken stored = refreshTokenRepository
                .findByTokenHash(hash(rawRefreshToken))
                .orElseThrow(this::sessionExpired);

        LocalDateTime now = LocalDateTime.now();

        if (stored.getRevokedAt() != null) {
            if (stored.getRevokedAt()
                    .isBefore(now.minusSeconds(REUSE_GRACE_SECONDS))) {
                refreshTokenRepository.revokeAllForStaff(stored.getStaffId(), now);
            }
            throw sessionExpired();
        }

        if (stored.getExpiresAt().isBefore(now)) {
            throw sessionExpired();
        }

        // Atomic: only one concurrent request can rotate a given token
        if (refreshTokenRepository.revokeIfActive(stored.getId(), now) == 0) {
            throw sessionExpired();
        }

        StaffAccount staff = staffRepository.findById(stored.getStaffId())
                .filter(StaffAccount::isActive)
                .orElseThrow(this::sessionExpired);

        return issueTokens(staff);
    }

    public void logout(String rawRefreshToken) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            return;
        }

        refreshTokenRepository.findByTokenHash(hash(rawRefreshToken))
                .ifPresent(token -> refreshTokenRepository
                        .revokeIfActive(token.getId(), LocalDateTime.now()));
    }

    @Scheduled(cron = "0 30 2 * * *", zone = "Asia/Kolkata")
    public void purgeExpiredRefreshTokens() {
        refreshTokenRepository.deleteExpired(LocalDateTime.now().minusDays(1));
    }

    private AuthResult issueTokens(StaffAccount staff) {
        byte[] randomBytes = new byte[32];
        secureRandom.nextBytes(randomBytes);
        String rawRefreshToken = Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(randomBytes);

        refreshTokenRepository.save(new RefreshToken(
                hash(rawRefreshToken),
                staff.getId(),
                LocalDateTime.now().plusDays(refreshTokenDays)
        ));

        AuthResponse response = new AuthResponse(
                jwtService.generateAccessToken(staff),
                "Bearer",
                jwtService.getAccessTokenSeconds(),
                new StaffProfileResponse(
                        staff.getId(),
                        staff.getFullName(),
                        staff.getEmail(),
                        staff.getRole().name(),
                        staff.isMustChangePassword()
                )
        );

        return new AuthResult(response, rawRefreshToken);
    }

    private String hash(String value) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(
                    digest.digest(value.getBytes(StandardCharsets.UTF_8))
            );
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException(exception);
        }
    }

    private UnauthorizedException invalidCredentials() {
        return new UnauthorizedException("Invalid email or password");
    }

    private UnauthorizedException sessionExpired() {
        return new UnauthorizedException(
                "Session expired. Please log in again."
        );
    }
}