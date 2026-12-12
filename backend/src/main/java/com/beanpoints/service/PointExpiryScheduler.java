package com.beanpoints.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.List;

import com.beanpoints.repository.PointLotRepository;

@Component
public class PointExpiryScheduler {

    private static final Logger logger =
            LoggerFactory.getLogger(PointExpiryScheduler.class);

    private final PointLotRepository pointLotRepository;
    private final PointExpiryService pointExpiryService;

    public PointExpiryScheduler(
            PointLotRepository pointLotRepository,
            PointExpiryService pointExpiryService
    ) {
        this.pointLotRepository = pointLotRepository;
        this.pointExpiryService = pointExpiryService;
    }

    @Scheduled(
            cron = "${beanpoints.points.expiry.cron:0 0 2 * * *}",
            zone = "Asia/Kolkata"
    )
    public void expirePoints() {
        LocalDateTime now = LocalDateTime.now();

        List<Long> memberIds =
                pointLotRepository.findMemberIdsWithExpiredLots(now);

        if (memberIds.isEmpty()) {
            logger.info("Point expiry completed. No expired point lots found.");
            return;
        }

        int processedMembers = 0;
        long totalExpiredPoints = 0;

        for (Long memberId : memberIds) {
            try {
                long expired = pointExpiryService
                        .expirePointsForMember(memberId);

                totalExpiredPoints = Math.addExact(
                        totalExpiredPoints,
                        expired
                );

                processedMembers++;
            } catch (Exception exception) {
                logger.error(
                        "Failed to expire points for member {}. "
                                + "The next scheduled run can retry.",
                        memberId,
                        exception
                );
            }
        }

        logger.info(
                "Point expiry completed. Members processed: {}, "
                        + "points expired: {}",
                processedMembers,
                totalExpiredPoints
        );
    }
}