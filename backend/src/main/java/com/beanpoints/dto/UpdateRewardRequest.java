package com.beanpoints.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record UpdateRewardRequest(

        @NotBlank(message = "Reward name is required")
        @Size(max = 100, message = "Reward name cannot exceed 100 characters")
        String name,

        @Size(max = 500, message = "Description cannot exceed 500 characters")
        String description,

        @Positive(message = "Points cost must be greater than zero")
        @Max(value = 1_000_000, message = "Points cost cannot exceed 1,000,000")
        long pointsCost,

        @Size(max = 500, message = "Image link cannot exceed 500 characters")
        @Pattern(
                regexp = "^$|^https?://\\S+$",
                message = "Image link must start with http:// or https://"
        )
        String imageUrl,

        // Boolean (not boolean): a missing value must be an error, not a silent "false"
        @NotNull(message = "Active is required")
        Boolean active
) {
}