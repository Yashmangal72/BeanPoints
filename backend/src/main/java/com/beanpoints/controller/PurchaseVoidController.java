package com.beanpoints.controller;

import com.beanpoints.dto.VoidPurchasePreviewResponse;
import com.beanpoints.dto.VoidPurchaseRequest;
import com.beanpoints.dto.VoidPurchaseResponse;
import com.beanpoints.security.AuthenticatedStaff;
import com.beanpoints.service.PurchaseVoidService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Only OWNER and MANAGER can reach these (see SecurityConfig). */
@RestController
@RequestMapping("/api/purchases/{purchaseId}")
public class PurchaseVoidController {

    private final PurchaseVoidService purchaseVoidService;

    public PurchaseVoidController(PurchaseVoidService purchaseVoidService) {
        this.purchaseVoidService = purchaseVoidService;
    }

    /** GET /api/purchases/12/void-preview: what a void would do. */
    @GetMapping("/void-preview")
    public ResponseEntity<VoidPurchasePreviewResponse> preview(
            @PathVariable Long purchaseId
    ) {
        return ResponseEntity.ok(purchaseVoidService.preview(purchaseId));
    }

    /** POST /api/purchases/12/void   { "reason": "Wrong amount entered" } */
    @PostMapping("/void")
    public ResponseEntity<VoidPurchaseResponse> voidPurchase(
            @PathVariable Long purchaseId,
            @Valid @RequestBody VoidPurchaseRequest request,
            @AuthenticationPrincipal AuthenticatedStaff staff
    ) {
        return ResponseEntity.ok(
                purchaseVoidService.voidPurchase(purchaseId, request, staff)
        );
    }
}