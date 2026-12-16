package com.beanpoints.security;

import com.beanpoints.repository.StaffAccountRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            JwtService jwtService,
            StaffAccountRepository staffRepository,
            RestSecurityErrorHandler errorHandler
    ) throws Exception {

        // Created here (not as a @Bean) so it only runs inside the security chain
        JwtAuthenticationFilter jwtFilter =
                new JwtAuthenticationFilter(jwtService, staffRepository);

        http
                .csrf(csrf -> csrf.disable())
                .cors(Customizer.withDefaults())
                .sessionManagement(session -> session
                        .sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .formLogin(form -> form.disable())
                .httpBasic(basic -> basic.disable())
                .logout(logout -> logout.disable())
                .exceptionHandling(handling -> handling
                        .authenticationEntryPoint(errorHandler)
                        .accessDeniedHandler(errorHandler))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .requestMatchers("/error").permitAll()
                        .requestMatchers(
                                "/api/auth/login",
                                "/api/auth/register",
                                "/api/auth/refresh",
                                "/api/auth/logout"
                        ).permitAll()

                        // Public "check my points" page for members (phone + date of birth)
                        .requestMatchers(HttpMethod.POST, "/api/public/lookup").permitAll()

                        // OWNER only
                        .requestMatchers("/api/staff/**").hasRole("OWNER")

                        // Rewards: everyone logged in can view, only OWNER/MANAGER change
                        .requestMatchers(HttpMethod.POST, "/api/rewards/**")
                        .hasAnyRole("OWNER", "MANAGER")
                        .requestMatchers(HttpMethod.PUT, "/api/rewards/**")
                        .hasAnyRole("OWNER", "MANAGER")
                        .requestMatchers(HttpMethod.PATCH, "/api/rewards/**")
                        .hasAnyRole("OWNER", "MANAGER")
                        .requestMatchers(HttpMethod.DELETE, "/api/rewards/**")
                        .hasAnyRole("OWNER", "MANAGER")

                        // Manual point adjustments: only OWNER/MANAGER
                        .requestMatchers(HttpMethod.POST, "/api/members/*/adjustments")
                        .hasAnyRole("OWNER", "MANAGER")

                        // Voiding a purchase (and its preview): only OWNER/MANAGER
                        .requestMatchers("/api/purchases/*/void", "/api/purchases/*/void-preview")
                        .hasAnyRole("OWNER", "MANAGER")

                        // Everything else just needs a valid login
                        .anyRequest().authenticated()
                )
                .addFilterBefore(
                        jwtFilter,
                        UsernamePasswordAuthenticationFilter.class
                );

        return http.build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(12);
    }

    /**
     * We verify passwords ourselves in AuthService. This placeholder stops
     * Spring Boot from creating its default user with a generated password.
     */
    @Bean
    public UserDetailsService userDetailsService() {
        return username -> {
            throw new UsernameNotFoundException("Not used");
        };
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource(
            @Value("${beanpoints.cors.allowed-origins}") String[] allowedOrigins
    ) {
        List<String> origins = Arrays.stream(allowedOrigins)
                .map(String::trim)
                .filter(origin -> !origin.isEmpty())
                .toList();

        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(origins);
        configuration.setAllowedMethods(
                List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")
        );
        configuration.setAllowedHeaders(
                List.of("Authorization", "Content-Type", "X-Requested-With")
        );
        configuration.setAllowCredentials(true);
        configuration.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source =
                new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }
}