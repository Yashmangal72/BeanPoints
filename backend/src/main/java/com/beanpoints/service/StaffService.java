package com.beanpoints.service;

import com.beanpoints.dto.CreateInviteResponse;
import com.beanpoints.dto.InviteResponse;
import com.beanpoints.dto.RegisterRequest;
import com.beanpoints.dto.StaffResponse;
import com.beanpoints.entity.InviteCode;
import com.beanpoints.entity.StaffAccount;
import com.beanpoints.entity.StaffRole;
import com.beanpoints.exception.BusinessRuleException;
import com.beanpoints.exception.DuplicateResourceException;
import com.beanpoints.exception.ResourceNotFoundException;
import com.beanpoints.repository.InviteCodeRepository;
import com.beanpoints.repository.RefreshTokenRepository;
import com.beanpoints.repository.StaffAccountRepository;
import com.beanpoints.security.TokenHasher;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

@Service
public class StaffService {

    // No 0/O/1/I so codes are easy to read out loud
    private static final String ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final int CODE_LENGTH = 12;
    private static final int DEFAULT_INVITE_DAYS = 7;

    private final StaffAccountRepository staffRepository;
    private final InviteCodeRepository inviteRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final SecureRandom secureRandom = new SecureRandom();

    public StaffService(
            StaffAccountRepository staffRepository,
            InviteCodeRepository inviteRepository,
            RefreshTokenRepository refreshTokenRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.staffRepository = staffRepository;
        this.inviteRepository = inviteRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordEncoder = passwordEncoder;
    }

    // Staff management (OWNER only, enforced in SecurityConfig)

    @Transactional(readOnly = true)
    public List<StaffResponse> listStaff() {
        return staffRepository.findAll(Sort.by("createdAt"))
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public StaffResponse updateRole(Long targetId, StaffRole newRole) {
        if (newRole == StaffRole.OWNER) {
            throw new BusinessRuleException("The OWNER role cannot be assigned");
        }

        StaffAccount target = findStaff(targetId);
        rejectOwnerChanges(target);

        target.setRole(newRole);
        return toResponse(staffRepository.save(target));
    }

    @Transactional
    public StaffResponse setActive(Long targetId, boolean active) {
        StaffAccount target = findStaff(targetId);
        rejectOwnerChanges(target);

        target.setActive(active);
        StaffAccount saved = staffRepository.save(target);

        if (!active) {
            refreshTokenRepository.revokeAllForStaff(
                    targetId,
                    LocalDateTime.now()
            );
        }

        return toResponse(saved);
    }

    // Invites (OWNER only)

    @Transactional
    public CreateInviteResponse createInvite(
            Long actorId,
            StaffRole role,
            Integer expiresInDays
    ) {
        if (role == StaffRole.OWNER) {
            throw new BusinessRuleException(
                    "An invite cannot grant the OWNER role"
            );
        }

        int days = expiresInDays == null ? DEFAULT_INVITE_DAYS : expiresInDays;
        String rawCode = generateCode();

        InviteCode invite = inviteRepository.save(new InviteCode(
                TokenHasher.sha256Hex(rawCode),
                role,
                LocalDateTime.now().plusDays(days),
                actorId
        ));

        return new CreateInviteResponse(
                invite.getId(),
                formatCode(rawCode),
                role.name(),
                invite.getExpiresAt()
        );
    }

    @Transactional(readOnly = true)
    public List<InviteResponse> listInvites() {
        List<InviteCode> invites =
                inviteRepository.findAllByOrderByCreatedAtDesc();

        Set<Long> staffIds = new HashSet<>();
        for (InviteCode invite : invites) {
            staffIds.add(invite.getCreatedById());
            if (invite.getUsedById() != null) {
                staffIds.add(invite.getUsedById());
            }
        }

        Map<Long, String> names = new HashMap<>();
        for (StaffAccount staff : staffRepository.findAllById(staffIds)) {
            names.put(staff.getId(), staff.getFullName());
        }

        LocalDateTime now = LocalDateTime.now();

        return invites.stream()
                .map(invite -> new InviteResponse(
                        invite.getId(),
                        invite.getRole().name(),
                        invite.getStatus(now),
                        invite.getCreatedAt(),
                        invite.getExpiresAt(),
                        names.get(invite.getCreatedById()),
                        invite.getUsedAt(),
                        invite.getUsedById() == null
                                ? null
                                : names.get(invite.getUsedById())
                ))
                .toList();
    }

    @Transactional
    public void revokeInvite(Long inviteId) {
        if (!inviteRepository.existsById(inviteId)) {
            throw new ResourceNotFoundException("Invite not found");
        }

        if (inviteRepository.revoke(inviteId, LocalDateTime.now()) == 0) {
            throw new BusinessRuleException(
                    "This invite was already used or revoked"
            );
        }
    }

    // Registration with an invitation code (public)

    @Transactional
    public StaffAccount register(RegisterRequest request) {
        LocalDateTime now = LocalDateTime.now();

        // Check the invite first so people without one can't probe emails

        InviteCode invite = inviteRepository
                .findByCodeHash(TokenHasher.sha256Hex(
                        normalizeCode(request.inviteCode())
                ))
                .filter(found -> found.isUsable(now))
                .orElseThrow(() -> new BusinessRuleException(
                        "Invite code is invalid or has expired"
                ));

        String email = request.email().trim().toLowerCase(Locale.ROOT);

        if (staffRepository.existsByEmailIgnoreCase(email)) {
            throw new DuplicateResourceException(
                    "An account with this email already exists"
            );
        }

        StaffAccount staff = new StaffAccount(
                request.fullName().trim(),
                email,
                passwordEncoder.encode(request.password()),
                invite.getRole(),
                false
        );

        try {
            staff = staffRepository.saveAndFlush(staff);
        } catch (DataIntegrityViolationException exception) {
            throw new DuplicateResourceException(
                    "An account with this email already exists"
            );
        }

        // If another request used the code first, this rolls back the account
        if (inviteRepository.consume(invite.getId(), staff.getId(), now) == 0) {
            throw new BusinessRuleException(
                    "Invite code is invalid or has expired"
            );
        }

        return staff;
    }

    // Change password (any logged-in staff)

    @Transactional
    public void changePassword(
            Long staffId,
            String currentPassword,
            String newPassword
    ) {
        StaffAccount staff = findStaff(staffId);

        if (!passwordEncoder.matches(currentPassword, staff.getPasswordHash())) {
            throw new BusinessRuleException("Current password is incorrect");
        }

        if (passwordEncoder.matches(newPassword, staff.getPasswordHash())) {
            throw new BusinessRuleException(
                    "New password must be different from the current password"
            );
        }

        staff.setPasswordHash(passwordEncoder.encode(newPassword));
        staff.setMustChangePassword(false);
        staffRepository.save(staff);

        // Sign out every other session
        refreshTokenRepository.revokeAllForStaff(staffId, LocalDateTime.now());
    }

    private StaffAccount findStaff(Long id) {
        return staffRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Staff account not found"
                ));
    }

    private void rejectOwnerChanges(StaffAccount target) {
        if (target.getRole() == StaffRole.OWNER) {
            throw new BusinessRuleException(
                    "The OWNER account cannot be modified"
            );
        }
    }

    private String generateCode() {
        StringBuilder code = new StringBuilder(CODE_LENGTH);
        for (int i = 0; i < CODE_LENGTH; i++) {
            code.append(ALPHABET.charAt(secureRandom.nextInt(ALPHABET.length())));
        }
        return code.toString();
    }

    private String formatCode(String raw) {
        return raw.substring(0, 4) + "-" + raw.substring(4, 8) + "-"
                + raw.substring(8, 12);
    }

    private String normalizeCode(String input) {
        return input.toUpperCase(Locale.ROOT).replaceAll("[^A-Z0-9]", "");
    }

    private StaffResponse toResponse(StaffAccount staff) {
        return new StaffResponse(
                staff.getId(),
                staff.getFullName(),
                staff.getEmail(),
                staff.getRole().name(),
                staff.isActive(),
                staff.isMustChangePassword(),
                staff.getLastLoginAt(),
                staff.getCreatedAt()
        );
    }
}