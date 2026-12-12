package com.beanpoints.controller;

import com.beanpoints.dto.PageResponse;
import com.beanpoints.dto.RedeemRewardRequest;
import com.beanpoints.dto.RedemptionHistoryResponse;
import com.beanpoints.dto.RedemptionResponse;
import com.beanpoints.service.RedemptionService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/redemptions")
public class RedemptionController {

    private final RedemptionService redemptionService;

    public RedemptionController(RedemptionService redemptionService) {
        this.redemptionService = redemptionService;
    }

    @GetMapping
    public ResponseEntity<PageResponse<RedemptionHistoryResponse>> getRedemptionHistory(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        return ResponseEntity.ok(
                redemptionService.getRedemptionHistory(page, size)
        );
    }

    @PostMapping
    public ResponseEntity<RedemptionResponse> redeemReward(
            @Valid @RequestBody RedeemRewardRequest request
    ) {
        RedemptionResponse response =
                redemptionService.redeemReward(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }
}