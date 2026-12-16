package com.beanpoints.controller;

import com.beanpoints.dto.MemberLookupRequest;
import com.beanpoints.dto.MemberLookupResponse;
import com.beanpoints.service.LookupRateLimiter;
import com.beanpoints.service.MemberLookupService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;
import java.util.Optional;

/**
 * Public (no login): a member checks their own points with phone + date of
 * birth. See SecurityConfig, where /api/public/** is opened up.
 */
@RestController
@RequestMapping("/api/public")
public class PublicLookupController {

    // One message for "no such phone", "wrong date" and "no date on file",
    // so nobody can use this page to find out who is a member.
    private static final String NOT_FOUND_MESSAGE =
            "We could not find a member with those details. "
                    + "Please check them, or ask at the counter.";

    private static final String BLOCKED_MESSAGE =
            "Too many attempts. Please try again in a few minutes, "
                    + "or ask at the counter.";

    private final MemberLookupService memberLookupService;
    private final LookupRateLimiter rateLimiter;

    public PublicLookupController(
            MemberLookupService memberLookupService,
            LookupRateLimiter rateLimiter
    ) {
        this.memberLookupService = memberLookupService;
        this.rateLimiter = rateLimiter;
    }

    /** POST /api/public/lookup   { "phone": "9876543210", "dateOfBirth": "2002-05-15" } */
    @PostMapping("/lookup")
    public ResponseEntity<?> lookup(
            @Valid @RequestBody MemberLookupRequest request,
            HttpServletRequest http
    ) {
        String address = clientAddress(http);

        if (rateLimiter.isBlocked(address, request.phone())) {
            return message(HttpStatus.TOO_MANY_REQUESTS, BLOCKED_MESSAGE);
        }

        Optional<MemberLookupResponse> found = memberLookupService.lookup(
                request.phone(),
                request.dateOfBirth()
        );

        if (found.isEmpty()) {
            rateLimiter.recordFailure(address, request.phone());
            return message(HttpStatus.NOT_FOUND, NOT_FOUND_MESSAGE);
        }

        rateLimiter.recordSuccess(request.phone());
        return ResponseEntity.ok(found.get());
    }

    // Behind a proxy (Render) the real address arrives in X-Forwarded-For.
    // It can be faked, which is why the per-phone limit exists as well.
    private String clientAddress(HttpServletRequest http) {
        String forwarded = http.getHeader("X-Forwarded-For");

        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }

        return http.getRemoteAddr();
    }

    private ResponseEntity<Map<String, Object>> message(
            HttpStatus status,
            String text
    ) {
        return ResponseEntity.status(status).body(Map.of(
                "status", status.value(),
                "message", text
        ));
    }
}