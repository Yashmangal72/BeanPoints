package com.beanpoints.controller;

import com.beanpoints.dto.AuthResponse;
import com.beanpoints.dto.ChangePasswordRequest;
import com.beanpoints.dto.LoginRequest;
import com.beanpoints.dto.RegisterRequest;
import com.beanpoints.dto.StaffProfileResponse;
import com.beanpoints.exception.UnauthorizedException;
import com.beanpoints.security.AuthenticatedStaff;
import com.beanpoints.service.AuthService;
import com.beanpoints.service.StaffService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private static final String REFRESH_COOKIE = "bp_refresh";

    private final AuthService authService;
    private final StaffService staffService;
    private final boolean cookieSecure;
    private final String cookieSameSite;
    private final long refreshTokenDays;

    public AuthController(
            AuthService authService,
            StaffService staffService,
            @Value("${beanpoints.auth.cookie.secure}") boolean cookieSecure,
            @Value("${beanpoints.auth.cookie.same-site}") String cookieSameSite,
            @Value("${beanpoints.jwt.refresh-token-days}") long refreshTokenDays
    ) {
        this.authService = authService;
        this.staffService = staffService;
        this.cookieSecure = cookieSecure;
        this.cookieSameSite = cookieSameSite;
        this.refreshTokenDays = refreshTokenDays;
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletResponse response
    ) {
        AuthService.AuthResult result =
                authService.login(request.email(), request.password());

        setRefreshCookie(response, result.refreshToken());
        return ResponseEntity.ok(result.auth());
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(
            @Valid @RequestBody RegisterRequest request,
            HttpServletResponse response
    ) {
        // Account + invite are committed together inside register()
        staffService.register(request);

        AuthService.AuthResult result =
                authService.login(request.email(), request.password());

        setRefreshCookie(response, result.refreshToken());
        return ResponseEntity.status(HttpStatus.CREATED).body(result.auth());
    }

    @PostMapping("/refresh")
    public ResponseEntity<AuthResponse> refresh(
            @CookieValue(name = REFRESH_COOKIE, required = false) String refreshToken,
            HttpServletRequest request,
            HttpServletResponse response
    ) {
        requireAjaxHeader(request);

        try {
            AuthService.AuthResult result = authService.refresh(refreshToken);
            setRefreshCookie(response, result.refreshToken());
            return ResponseEntity.ok(result.auth());
        } catch (UnauthorizedException exception) {
            clearRefreshCookie(response);
            throw exception;
        }
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(
            @CookieValue(name = REFRESH_COOKIE, required = false) String refreshToken,
            HttpServletRequest request,
            HttpServletResponse response
    ) {
        requireAjaxHeader(request);

        authService.logout(refreshToken);
        clearRefreshCookie(response);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/me")
    public ResponseEntity<StaffProfileResponse> me(
            @AuthenticationPrincipal AuthenticatedStaff staff
    ) {
        return ResponseEntity.ok(new StaffProfileResponse(
                staff.id(),
                staff.fullName(),
                staff.email(),
                staff.role().name(),
                staff.mustChangePassword()
        ));
    }

    @PostMapping("/change-password")
    public ResponseEntity<AuthResponse> changePassword(
            @AuthenticationPrincipal AuthenticatedStaff staff,
            @Valid @RequestBody ChangePasswordRequest request,
            HttpServletResponse response
    ) {
        // Signs out all sessions, then we start a fresh one for this user
        staffService.changePassword(
                staff.id(),
                request.currentPassword(),
                request.newPassword()
        );

        AuthService.AuthResult result =
                authService.login(staff.email(), request.newPassword());

        setRefreshCookie(response, result.refreshToken());
        return ResponseEntity.ok(result.auth());
    }

    /**
     * Cookie-based endpoints must be called by our own frontend. A custom
     * header can't be sent cross-site without passing CORS, which blocks CSRF.
     */
    private void requireAjaxHeader(HttpServletRequest request) {
        if (request.getHeader("X-Requested-With") == null) {
            throw new UnauthorizedException("Missing required request header");
        }
    }

    private void setRefreshCookie(HttpServletResponse response, String token) {
        ResponseCookie cookie = ResponseCookie.from(REFRESH_COOKIE, token)
                .httpOnly(true)
                .secure(cookieSecure)
                .sameSite(cookieSameSite)
                .path("/api/auth")
                .maxAge(Duration.ofDays(refreshTokenDays))
                .build();

        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    private void clearRefreshCookie(HttpServletResponse response) {
        ResponseCookie cookie = ResponseCookie.from(REFRESH_COOKIE, "")
                .httpOnly(true)
                .secure(cookieSecure)
                .sameSite(cookieSameSite)
                .path("/api/auth")
                .maxAge(Duration.ZERO)
                .build();

        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }
}