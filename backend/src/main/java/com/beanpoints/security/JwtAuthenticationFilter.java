package com.beanpoints.security;

import com.beanpoints.entity.StaffAccount;
import com.beanpoints.repository.StaffAccountRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;
import java.util.Optional;

/**
 * Validates the Bearer access token, then loads the staff account from the
 * database on every request. This means a deactivated account or a changed
 * role takes effect immediately, not when the token expires.
 */
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final StaffAccountRepository staffRepository;

    public JwtAuthenticationFilter(
            JwtService jwtService,
            StaffAccountRepository staffRepository
    ) {
        this.jwtService = jwtService;
        this.staffRepository = staffRepository;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {

        String header = request.getHeader("Authorization");

        if (header != null
                && header.startsWith("Bearer ")
                && SecurityContextHolder.getContext().getAuthentication() == null) {

            String token = header.substring(7).trim();

            Optional<StaffAccount> staff = jwtService.parseStaffId(token)
                    .flatMap(staffRepository::findById)
                    .filter(StaffAccount::isActive);

            staff.ifPresent(account -> {
                AuthenticatedStaff principal = new AuthenticatedStaff(
                        account.getId(),
                        account.getFullName(),
                        account.getEmail(),
                        account.getRole(),
                        account.isMustChangePassword()
                );

                UsernamePasswordAuthenticationToken authentication =
                        new UsernamePasswordAuthenticationToken(
                                principal,
                                null,
                                List.of(new SimpleGrantedAuthority(
                                        "ROLE_" + account.getRole().name()
                                ))
                        );

                SecurityContextHolder.getContext()
                        .setAuthentication(authentication);
            });
        }

        filterChain.doFilter(request, response);
    }
}