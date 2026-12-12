package com.beanpoints.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

// points > 0 adds points, points < 0 removes them. Zero is rejected by the service.
public record AdjustPointsRequest(

        @NotNull(message = "Points are required")
        @Min(value = -100000, message = "You can adjust at most 100,000 points at a time")
        @Max(value = 100000, message = "You can adjust at most 100,000 points at a time")
        Long points,

        @NotBlank(message = "A reason is required")
        @Size(max = 200, message = "Reason cannot exceed 200 characters")
        String reason
) {
}