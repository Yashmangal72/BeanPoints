package com.beanpoints.controller;

import com.beanpoints.dto.EarningRulesResponse;
import com.beanpoints.dto.PageResponse;
import com.beanpoints.dto.PurchaseResponse;
import com.beanpoints.dto.RecordPurchaseRequest;
import com.beanpoints.service.PurchaseService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/purchases")
public class PurchaseController {

    private final PurchaseService purchaseService;

    public PurchaseController(PurchaseService purchaseService) {
        this.purchaseService = purchaseService;
    }

    @PostMapping
    public ResponseEntity<PurchaseResponse> recordPurchase(
            @Valid @RequestBody RecordPurchaseRequest request
    ) {
        PurchaseResponse response =
                purchaseService.recordPurchase(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    /** GET /api/purchases/earning-rules */
    @GetMapping("/earning-rules")
    public ResponseEntity<EarningRulesResponse> getEarningRules() {
        return ResponseEntity.ok(purchaseService.getEarningRules());
    }

    @GetMapping
    public ResponseEntity<PageResponse<PurchaseResponse>>
    getPurchaseHistory(
            @PageableDefault(
                    size = 10,
                    sort = "createdAt",
                    direction = Sort.Direction.DESC
            )
            Pageable pageable
    ) {
        return ResponseEntity.ok(
                purchaseService.getPurchaseHistory(pageable)
        );
    }
}