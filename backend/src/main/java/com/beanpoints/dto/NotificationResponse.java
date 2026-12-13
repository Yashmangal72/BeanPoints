package com.beanpoints.dto;

/**
 * One alert for the bell. Alerts are worked out on the fly from live data,
 * so nothing is stored. The id changes when the situation changes (for
 * example every day), which is how the app knows to show it as new again.
 *
 * @param type EXPIRING, BIRTHDAY or TIER (decides the icon)
 * @param link page inside the app that the alert opens
 */
public record NotificationResponse(
        String id,
        String type,
        String title,
        String message,
        String link
) {
}