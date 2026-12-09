package com.agritrack.expert.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.List;

public record UpsertExpertProfileRequest(
        @NotBlank(message = "Specialization is required")
        @Size(max = 150, message = "Specialization must be at most 150 characters")
        String specialization,

        @NotBlank(message = "Qualification is required")
        @Size(max = 150, message = "Qualification must be at most 150 characters")
        String qualification,

        @Min(value = 0, message = "Experience years cannot be negative")
        @Max(value = 80, message = "Experience years cannot exceed 80")
        int experienceYears,

        @NotBlank(message = "Languages spoken is required")
        @Size(max = 120, message = "Languages spoken must be at most 120 characters")
        String languagesSpoken,

        @Size(max = 2000, message = "Bio must be at most 2000 characters")
        String bio,

        List<@Size(max = 60, message = "Each slot must be at most 60 characters") String> availableSlots,

        Boolean isAcceptingRequests,

        @DecimalMin(value = "0.00", message = "Consultation fee cannot be negative")
        @Digits(integer = 8, fraction = 2)
        BigDecimal consultationFee
) {
}
