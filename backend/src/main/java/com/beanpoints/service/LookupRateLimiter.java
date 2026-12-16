package com.beanpoints.service;

import org.springframework.stereotype.Component;

import java.util.ArrayDeque;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Slows down guessing on the public lookup page. Only FAILED attempts count:
 * 5 wrong tries for one phone number, or 15 from one address, block further
 * tries for 15 minutes. It lives in memory, so it resets when the server
 * restarts (fine for one server; use a shared store such as Redis if you ever
 * run several).
 */
@Component
public class LookupRateLimiter {

    private static final long WINDOW_MS = 15 * 60 * 1000L;
    private static final int MAX_PER_PHONE = 5;
    private static final int MAX_PER_ADDRESS = 15;
    private static final int CLEANUP_ABOVE = 10_000;

    private final ConcurrentHashMap<String, ArrayDeque<Long>> failures =
            new ConcurrentHashMap<>();

    public boolean isBlocked(String address, String phone) {
        return count("ip:" + address) >= MAX_PER_ADDRESS
                || count("phone:" + phone) >= MAX_PER_PHONE;
    }

    public void recordFailure(String address, String phone) {
        add("ip:" + address);
        add("phone:" + phone);

        if (failures.size() > CLEANUP_ABOVE) {
            long cutoff = System.currentTimeMillis() - WINDOW_MS;
            failures.entrySet().removeIf(entry -> {
                synchronized (entry.getValue()) {
                    return entry.getValue().isEmpty()
                            || entry.getValue().peekLast() < cutoff;
                }
            });
        }
    }

    /** A correct lookup clears the phone's counter. */
    public void recordSuccess(String phone) {
        failures.remove("phone:" + phone);
    }

    private int count(String key) {
        ArrayDeque<Long> hits = failures.get(key);

        if (hits == null) {
            return 0;
        }

        synchronized (hits) {
            prune(hits);
            return hits.size();
        }
    }

    private void add(String key) {
        ArrayDeque<Long> hits =
                failures.computeIfAbsent(key, k -> new ArrayDeque<>());

        synchronized (hits) {
            prune(hits);
            hits.addLast(System.currentTimeMillis());
        }
    }

    private void prune(ArrayDeque<Long> hits) {
        long cutoff = System.currentTimeMillis() - WINDOW_MS;

        while (!hits.isEmpty() && hits.peekFirst() < cutoff) {
            hits.removeFirst();
        }
    }
}