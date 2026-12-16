package com.beanpoints.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record VoidPurchaseRequest(

        @NotBlank(message = "A reason is required")
        @Size(max = 150, message = "Reason cannot exceed 150 characters")
        String reason
) {
}