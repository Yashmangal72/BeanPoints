package com.beanpoints.controller;

import com.beanpoints.dto.CreateMemberRequest;
import com.beanpoints.dto.MemberOverviewResponse;
import com.beanpoints.dto.MemberPurchaseResponse;
import com.beanpoints.dto.MemberRedemptionResponse;
import com.beanpoints.dto.MemberResponse;
import com.beanpoints.dto.PageResponse;
import com.beanpoints.dto.UpdateMemberRequest;
import com.beanpoints.entity.MembershipTier;
import com.beanpoints.service.MemberService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/members")
public class MemberController {

    private final MemberService memberService;

    public MemberController(MemberService memberService) {
        this.memberService = memberService;
    }

    /**
     * GET /api/members?search=rahul&tier=GOLD&sort=newest&page=0&size=10
     * sort: newest (default) | oldest | name | points
     */
    @GetMapping
    public ResponseEntity<PageResponse<MemberResponse>> getAllMembers(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) MembershipTier tier,
            @RequestParam(defaultValue = "newest") String sort,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        return ResponseEntity.ok(
                memberService.getAllMembers(search, tier, sort, page, size)
        );
    }

    /** GET /api/members/tier-counts -> { ALL, BRONZE, SILVER, GOLD, PLATINUM } */
    @GetMapping("/tier-counts")
    public ResponseEntity<Map<String, Long>> getTierCounts() {
        return ResponseEntity.ok(memberService.getTierCounts());
    }

    @GetMapping("/{id}")
    public ResponseEntity<MemberResponse> getMemberById(
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(memberService.getMemberById(id));
    }

    /** Profile + lifetime stats + tier progress, for the Member Details page. */
    @GetMapping("/{id}/overview")
    public ResponseEntity<MemberOverviewResponse> getMemberOverview(
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(memberService.getMemberOverview(id));
    }

    @GetMapping("/{id}/purchases")
    public ResponseEntity<PageResponse<MemberPurchaseResponse>>
    getMemberPurchases(
            @PathVariable Long id,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        return ResponseEntity.ok(
                memberService.getMemberPurchases(id, page, size)
        );
    }

    @GetMapping("/{id}/redemptions")
    public ResponseEntity<PageResponse<MemberRedemptionResponse>>
    getMemberRedemptions(
            @PathVariable Long id,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        return ResponseEntity.ok(
                memberService.getMemberRedemptions(id, page, size)
        );
    }

    @PostMapping
    public ResponseEntity<MemberResponse> createMember(
            @Valid @RequestBody CreateMemberRequest request
    ) {
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(memberService.createMember(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<MemberResponse> updateMember(
            @PathVariable Long id,
            @Valid @RequestBody UpdateMemberRequest request
    ) {
        return ResponseEntity.ok(
                memberService.updateMember(id, request)
        );
    }
}