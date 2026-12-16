package com.beanpoints.mapper;

import com.beanpoints.dto.PurchaseResponse;
import com.beanpoints.entity.Purchase;
import org.springframework.stereotype.Component;

@Component
public class PurchaseMapper {

    public PurchaseResponse toResponse(Purchase purchase) {
        return new PurchaseResponse(
                purchase.getId(),
                purchase.getMember().getId(),
                purchase.getMember().getFullName(),
                purchase.getAmount(),
                purchase.getPointsEarned(),
                purchase.getMember().getPointsBalance(),
                purchase.getCreatedAt(),
                purchase.isVoided(),
                purchase.getVoidedAt(),
                purchase.getVoidReason()
        );
    }
}