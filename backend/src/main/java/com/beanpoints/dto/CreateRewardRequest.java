package com.beanpoints.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record CreateRewardRequest(

        @NotBlank(message = "Reward name is required")
        @Size(max = 100, message = "Reward name cannot exceed 100 characters")
        String name,

        @Size(max = 500, message = "Description cannot exceed 500 characters")
        String description,

        @Positive(message = "Points cost must be greater than zero")
        @Max(value = 1_000_000, message = "Points cost cannot exceed 1,000,000")
        long pointsCost,

        // Optional. Empty is fine; otherwise it must be an http(s) link.
        @Size(max = 500, message = "Image link cannot exceed 500 characters")
        @Pattern(
                regexp = "^$|^https?://\\S+$",
                message = "Image link must start with http:// or https://"
        )
        String imageUrl
) {
}