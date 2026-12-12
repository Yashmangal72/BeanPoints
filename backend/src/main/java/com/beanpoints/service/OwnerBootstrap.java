package com.beanpoints.service;

import com.beanpoints.entity.StaffAccount;
import com.beanpoints.entity.StaffRole;
import com.beanpoints.repository.StaffAccountRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.Locale;

//Creates the first OWNER from environment variables if none exists yet.
@Component
public class OwnerBootstrap implements ApplicationRunner {

    private static final Logger log =
            LoggerFactory.getLogger(OwnerBootstrap.class);

    private final StaffAccountRepository staffRepository;
    private final PasswordEncoder passwordEncoder;
    private final String ownerName;
    private final String ownerEmail;
    private final String ownerPassword;

    public OwnerBootstrap(
            StaffAccountRepository staffRepository,
            PasswordEncoder passwordEncoder,
            @Value("${beanpoints.bootstrap.owner.name}") String ownerName,
            @Value("${beanpoints.bootstrap.owner.email}") String ownerEmail,
            @Value("${beanpoints.bootstrap.owner.password}") String ownerPassword
    ) {
        this.staffRepository = staffRepository;
        this.passwordEncoder = passwordEncoder;
        this.ownerName = ownerName;
        this.ownerEmail = ownerEmail;
        this.ownerPassword = ownerPassword;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (staffRepository.existsByRole(StaffRole.OWNER)) {
            return;
        }

        if (ownerEmail == null || ownerEmail.isBlank()
                || ownerPassword == null || ownerPassword.isBlank()) {
            log.warn("No OWNER account exists. Set BOOTSTRAP_OWNER_EMAIL and "
                    + "BOOTSTRAP_OWNER_PASSWORD and restart to create one.");
            return;
        }

        if (!ownerEmail.contains("@")) {
            throw new IllegalStateException(
                    "BOOTSTRAP_OWNER_EMAIL is not a valid email"
            );
        }

        if (ownerPassword.length() < 12) {
            throw new IllegalStateException(
                    "BOOTSTRAP_OWNER_PASSWORD must be at least 12 characters"
            );
        }

        StaffAccount owner = new StaffAccount(
                ownerName.trim(),
                ownerEmail.trim().toLowerCase(Locale.ROOT),
                passwordEncoder.encode(ownerPassword),
                StaffRole.OWNER,
                false
        );

        staffRepository.save(owner);

        log.info("Created initial OWNER account for {}. Remove the "
                + "BOOTSTRAP_OWNER_* variables now.", owner.getEmail());
    }
}