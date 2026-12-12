package com.beanpoints.controller;

import com.beanpoints.dto.CreateInviteRequest;
import com.beanpoints.dto.CreateInviteResponse;
import com.beanpoints.dto.InviteResponse;
import com.beanpoints.dto.StaffResponse;
import com.beanpoints.dto.UpdateStaffRoleRequest;
import com.beanpoints.security.AuthenticatedStaff;
import com.beanpoints.service.StaffService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Every route here is OWNER-only (see SecurityConfig: /api/staff/**). */
@RestController
@RequestMapping("/api/staff")
public class StaffController {

    private final StaffService staffService;

    public StaffController(StaffService staffService) {
        this.staffService = staffService;
    }

    @GetMapping
    public ResponseEntity<List<StaffResponse>> listStaff() {
        return ResponseEntity.ok(staffService.listStaff());
    }

    @PatchMapping("/{id}/role")
    public ResponseEntity<StaffResponse> updateRole(
            @PathVariable Long id,
            @Valid @RequestBody UpdateStaffRoleRequest request
    ) {
        return ResponseEntity.ok(staffService.updateRole(id, request.role()));
    }

    @PatchMapping("/{id}/deactivate")
    public ResponseEntity<StaffResponse> deactivate(@PathVariable Long id) {
        return ResponseEntity.ok(staffService.setActive(id, false));
    }

    @PatchMapping("/{id}/activate")
    public ResponseEntity<StaffResponse> activate(@PathVariable Long id) {
        return ResponseEntity.ok(staffService.setActive(id, true));
    }

    @PostMapping("/invites")
    public ResponseEntity<CreateInviteResponse> createInvite(
            @AuthenticationPrincipal AuthenticatedStaff actor,
            @Valid @RequestBody CreateInviteRequest request
    ) {
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(staffService.createInvite(
                        actor.id(),
                        request.role(),
                        request.expiresInDays()
                ));
    }

    @GetMapping("/invites")
    public ResponseEntity<List<InviteResponse>> listInvites() {
        return ResponseEntity.ok(staffService.listInvites());
    }

    @DeleteMapping("/invites/{id}")
    public ResponseEntity<Void> revokeInvite(@PathVariable Long id) {
        staffService.revokeInvite(id);
        return ResponseEntity.noContent().build();
    }
}