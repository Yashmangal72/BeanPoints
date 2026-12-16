package com.beanpoints.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Pattern;

import java.time.LocalDate;

/** What a member types on the public "check my points" page. */
public record MemberLookupRequest(

        @Pattern(
                regexp = "^[6-9]\\d{9}$",
                message = "Enter a valid 10-digit mobile number"
        )
        String phone,

        @NotNull(message = "Date of birth is required")
        @Past(message = "Date of birth must be in the past")
        LocalDate dateOfBirth
) {
}