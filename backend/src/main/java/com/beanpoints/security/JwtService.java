package com.beanpoints.security;

import com.beanpoints.entity.StaffAccount;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.Optional;

@Service
public class JwtService {

    private final SecretKey key;
    private final String issuer;
    private final long accessTokenMinutes;

    public JwtService(
            @Value("${beanpoints.jwt.secret}") String secret,
            @Value("${beanpoints.jwt.issuer}") String issuer,
            @Value("${beanpoints.jwt.access-token-minutes}") long accessTokenMinutes
    ) {
        byte[] secretBytes = secret == null
                ? new byte[0]
                : secret.getBytes(StandardCharsets.UTF_8);

        if (secretBytes.length < 32) {
            throw new IllegalStateException(
                    "JWT_SECRET must be set and at least 32 characters long"
            );
        }

        this.key = Keys.hmacShaKeyFor(secretBytes);
        this.issuer = issuer;
        this.accessTokenMinutes = accessTokenMinutes;
    }

    public String generateAccessToken(StaffAccount staff) {
        long now = System.currentTimeMillis();

        return Jwts.builder()
                .issuer(issuer)
                .subject(String.valueOf(staff.getId()))
                .claim("role", staff.getRole().name())
                .issuedAt(new Date(now))
                .expiration(new Date(now + accessTokenMinutes * 60_000L))
                .signWith(key)
                .compact();
    }

    /** Returns the staff id if the token is valid and unexpired. */
    public Optional<Long> parseStaffId(String token) {
        try {
            String subject = Jwts.parser()
                    .verifyWith(key)
                    .requireIssuer(issuer)
                    .build()
                    .parseSignedClaims(token)
                    .getPayload()
                    .getSubject();

            return Optional.of(Long.parseLong(subject));
        } catch (JwtException | IllegalArgumentException exception) {
            return Optional.empty();
        }
    }

    public long getAccessTokenSeconds() {
        return accessTokenMinutes * 60L;
    }
}