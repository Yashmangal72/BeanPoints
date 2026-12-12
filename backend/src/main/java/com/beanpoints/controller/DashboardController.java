package com.beanpoints.controller;

import com.beanpoints.dto.DashboardResponse;
import com.beanpoints.dto.PointsActivityResponse;
import com.beanpoints.entity.StaffRole;
import com.beanpoints.security.AuthenticatedStaff;
import com.beanpoints.service.DashboardService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    /** GET /api/dashboard?days=30   (days: 7, 30 or 90) */
    @GetMapping
    public ResponseEntity<DashboardResponse> getDashboard(
            @RequestParam(defaultValue = "30") int days,
            @AuthenticationPrincipal AuthenticatedStaff staff
    ) {
        // STAFF can see activity and points, but not money figures
        boolean includeFinancials = staff.role() != StaffRole.STAFF;

        return ResponseEntity.ok(
                dashboardService.getDashboard(days, includeFinancials)
        );
    }

    /** GET /api/dashboard/points-activity?days=7   (days: 7, 30 or 90) */
    @GetMapping("/points-activity")
    public ResponseEntity<List<PointsActivityResponse>> getPointsActivity(
            @RequestParam(defaultValue = "7") int days
    ) {
        return ResponseEntity.ok(dashboardService.getPointsActivity(days));
    }
}