package com.beanpoints.service;

import com.beanpoints.dto.DashboardResponse;
import com.beanpoints.dto.PointsActivityResponse;
import com.beanpoints.repository.DashboardRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;

@Service
public class DashboardService {

    public static final int DEFAULT_DAYS = 30;

    private static final Set<Integer> ALLOWED_DAYS = Set.of(7, 30, 90);
    private static final int RECENT_ACTIVITY_LIMIT = 5;
    private static final int TOP_REWARDS_LIMIT = 5;

    private final DashboardRepository dashboardRepository;

    public DashboardService(DashboardRepository dashboardRepository) {
        this.dashboardRepository = dashboardRepository;
    }

    /**
     * @param days              7, 30 or 90 (anything else becomes 30)
     * @param includeFinancials false for STAFF: revenue is returned as null
     */
    @Transactional(readOnly = true)
    public DashboardResponse getDashboard(int days, boolean includeFinancials) {
        int range = normalizeDays(days);
        LocalDateTime since = LocalDate.now()
                .minusDays(range - 1L)
                .atStartOfDay();

        BigDecimal totalRevenue = includeFinancials
                ? dashboardRepository.calculateRevenue()
                : null;

        BigDecimal periodRevenue = includeFinancials
                ? dashboardRepository.calculateRevenueSince(since)
                : null;

        DashboardResponse.Totals totals = new DashboardResponse.Totals(
                dashboardRepository.countMembers(),
                dashboardRepository.countPurchases(),
                totalRevenue,
                dashboardRepository.countRedemptions(),
                dashboardRepository.calculatePointsIssued(),
                dashboardRepository.calculatePointsRedeemed(),
                dashboardRepository.calculatePointsExpired(),
                dashboardRepository.calculateOutstandingPoints()
        );

        DashboardResponse.PeriodStats period = new DashboardResponse.PeriodStats(
                dashboardRepository.countMembersSince(since),
                dashboardRepository.countPurchasesSince(since),
                periodRevenue,
                dashboardRepository.countRedemptionsSince(since),
                dashboardRepository.calculatePointsIssuedSince(since),
                dashboardRepository.calculatePointsRedeemedSince(since)
        );

        return new DashboardResponse(
                range,
                totals,
                period,
                dashboardRepository.getTierDistribution(),
                dashboardRepository.getRecentActivity(RECENT_ACTIVITY_LIMIT),
                dashboardRepository.getTopRewards(since, TOP_REWARDS_LIMIT)
        );
    }

    @Transactional(readOnly = true)
    public List<PointsActivityResponse> getPointsActivity(int days) {
        return dashboardRepository.getPointsActivity(normalizeDays(days));
    }

    private int normalizeDays(int days) {
        return ALLOWED_DAYS.contains(days) ? days : DEFAULT_DAYS;
    }
}