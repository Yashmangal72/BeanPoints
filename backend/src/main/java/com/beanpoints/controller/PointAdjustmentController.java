package com.beanpoints.controller;

import com.beanpoints.dto.AdjustPointsRequest;
import com.beanpoints.dto.AdjustPointsResponse;
import com.beanpoints.service.PointAdjustmentService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/members/{memberId}/adjustments")
public class PointAdjustmentController {

    private final PointAdjustmentService pointAdjustmentService;

    public PointAdjustmentController(
            PointAdjustmentService pointAdjustmentService
    ) {
        this.pointAdjustmentService = pointAdjustmentService;
    }

    /**
     * POST /api/members/5/adjustments   { "points": -50, "reason": "Wrong amount entered" }
     * Only OWNER and MANAGER (see SecurityConfig).
     */
    @PostMapping
    public ResponseEntity<AdjustPointsResponse> adjustPoints(
            @PathVariable Long memberId,
            @Valid @RequestBody AdjustPointsRequest request
    ) {
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(pointAdjustmentService.adjustPoints(memberId, request));
    }
}