package com.beanpoints.service;

import com.beanpoints.dto.DashboardInsightsResponse;
import com.beanpoints.repository.DashboardInsightsRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;

@Service
public class DashboardInsightsService {

    private static final Set<Integer> ALLOWED_DAYS = Set.of(7, 30, 90);
    private static final int DEFAULT_DAYS = 30;
    private static final int LIST_LIMIT = 5;

    private final DashboardInsightsRepository repository;

    public DashboardInsightsService(DashboardInsightsRepository repository) {
        this.repository = repository;
    }

    /** @param days 7, 30 or 90 (anything else becomes 30): the top-earners period */
    @Transactional(readOnly = true)
    public DashboardInsightsResponse getInsights(int days) {
        int range = ALLOWED_DAYS.contains(days) ? days : DEFAULT_DAYS;

        LocalDateTime now = LocalDateTime.now();
        LocalDateTime since = LocalDate.now()
                .minusDays(range - 1L)
                .atStartOfDay();

        long[] week = repository.sumExpiringBetween(now, now.plusDays(7));
        long[] month = repository.sumExpiringBetween(now, now.plusDays(30));

        List<DashboardInsightsResponse.ExpiringMember> soonest =
                repository.findSoonestExpiring(now, now.plusDays(30), LIST_LIMIT);

        return new DashboardInsightsResponse(
                range,
                new DashboardInsightsResponse.ExpiringSoon(
                        week[0],
                        week[1],
                        month[0],
                        month[1],
                        soonest
                ),
                repository.findTopEarners(since, LIST_LIMIT)
        );
    }
}