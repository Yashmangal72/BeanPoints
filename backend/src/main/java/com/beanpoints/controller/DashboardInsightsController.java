package com.beanpoints.controller;

import com.beanpoints.dto.DashboardInsightsResponse;
import com.beanpoints.service.DashboardInsightsService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/dashboard/insights")
public class DashboardInsightsController {

    private final DashboardInsightsService dashboardInsightsService;

    public DashboardInsightsController(
            DashboardInsightsService dashboardInsightsService
    ) {
        this.dashboardInsightsService = dashboardInsightsService;
    }

    /** GET /api/dashboard/insights?days=30   (days: 7, 30 or 90) */
    @GetMapping
    public ResponseEntity<DashboardInsightsResponse> getInsights(
            @RequestParam(defaultValue = "30") int days
    ) {
        return ResponseEntity.ok(dashboardInsightsService.getInsights(days));
    }
}