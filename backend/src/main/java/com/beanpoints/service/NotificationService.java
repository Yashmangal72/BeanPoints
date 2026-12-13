package com.beanpoints.service;

import com.beanpoints.dto.NotificationResponse;
import com.beanpoints.entity.MembershipTier;
import com.beanpoints.repository.DashboardInsightsRepository;
import com.beanpoints.repository.NotificationRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.NumberFormat;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;

/**
 * Builds the alerts shown under the bell. Nothing is stored: every call
 * looks at the live data, so an alert disappears by itself once it is dealt
 * with (for example the member reaches the next tier).
 */
@Service
public class NotificationService {

    private static final int EXPIRY_WINDOW_DAYS = 7;
    private static final long TIER_WINDOW_POINTS = 100; // "close" = within 100 points
    private static final int MAX_TIER_ALERTS = 5;
    private static final int NAMES_SHOWN = 3;

    private final DashboardInsightsRepository insightsRepository;
    private final NotificationRepository notificationRepository;
    private final MembershipTierService membershipTierService;

    public NotificationService(
            DashboardInsightsRepository insightsRepository,
            NotificationRepository notificationRepository,
            MembershipTierService membershipTierService
    ) {
        this.insightsRepository = insightsRepository;
        this.notificationRepository = notificationRepository;
        this.membershipTierService = membershipTierService;
    }

    @Transactional(readOnly = true)
    public List<NotificationResponse> getNotifications() {
        List<NotificationResponse> alerts = new ArrayList<>();
        LocalDate today = LocalDate.now();

        addExpiringAlert(alerts, today);
        addBirthdayAlert(alerts, today);
        addTierAlerts(alerts);

        return alerts;
    }

    // Points that will expire in the next 7 days
    private void addExpiringAlert(List<NotificationResponse> alerts, LocalDate today) {
        LocalDateTime now = LocalDateTime.now();
        long[] soon = insightsRepository.sumExpiringBetween(
                now,
                now.plusDays(EXPIRY_WINDOW_DAYS)
        );

        if (soon[0] <= 0) {
            return;
        }

        alerts.add(new NotificationResponse(
                "expiring:" + today + ":" + soon[0],
                "EXPIRING",
                "Points expiring soon",
                number(soon[0]) + " points held by " + plural(soon[1], "member")
                        + " expire within " + EXPIRY_WINDOW_DAYS + " days.",
                "/dashboard"
        ));
    }

    // Members whose birthday is today
    private void addBirthdayAlert(List<NotificationResponse> alerts, LocalDate today) {
        List<Object[]> birthdays = notificationRepository.findBirthdays(today);

        if (birthdays.isEmpty()) {
            return;
        }

        List<String> names = new ArrayList<>();

        for (Object[] row : birthdays) {
            if (names.size() == NAMES_SHOWN) {
                break;
            }
            names.add((String) row[1]);
        }

        int others = birthdays.size() - names.size();
        String who = String.join(", ", names)
                + (others > 0 ? " and " + others + " more" : "");

        // One person opens their page; several open the members list
        String link = birthdays.size() == 1
                ? "/members/" + birthdays.get(0)[0]
                : "/members";

        alerts.add(new NotificationResponse(
                "birthday:" + today,
                "BIRTHDAY",
                birthdays.size() == 1 ? "Birthday today" : "Birthdays today",
                who + (birthdays.size() == 1 ? " has" : " have") + " a birthday today.",
                link
        ));
    }

    // Members who are only a few points short of the next tier
    private void addTierAlerts(List<NotificationResponse> alerts) {
        MembershipTier[] tiers = MembershipTier.values();
        List<Object[]> close = new ArrayList<>(); // [id, name, pointsToGo, nextTier]

        for (int i = 0; i < tiers.length - 1; i++) {
            long target = membershipTierService.getThreshold(tiers[i + 1]);
            long from = Math.max(0, target - TIER_WINDOW_POINTS);

            for (Object[] row : notificationRepository.findNearNextTier(
                    tiers[i], from, target, MAX_TIER_ALERTS
            )) {
                close.add(new Object[]{
                        row[0],
                        row[1],
                        target - ((Number) row[2]).longValue(),
                        tiers[i + 1]
                });
            }
        }

        // Closest to upgrading first
        close.sort(Comparator.comparingLong(row -> (Long) row[2]));

        for (Object[] row : close.subList(0, Math.min(MAX_TIER_ALERTS, close.size()))) {
            MembershipTier next = (MembershipTier) row[3];

            alerts.add(new NotificationResponse(
                    "tier:" + row[0] + ":" + next,
                    "TIER",
                    "Close to an upgrade",
                    row[1] + " is " + number((Long) row[2]) + " points from "
                            + capitalise(next.name()) + ".",
                    "/members/" + row[0]
            ));
        }
    }

    private static String number(long value) {
        return NumberFormat.getIntegerInstance(Locale.forLanguageTag("en-IN")).format(value);
    }

    private static String plural(long count, String word) {
        return count + " " + word + (count == 1 ? "" : "s");
    }

    private static String capitalise(String text) {
        return text.charAt(0) + text.substring(1).toLowerCase();
    }
}