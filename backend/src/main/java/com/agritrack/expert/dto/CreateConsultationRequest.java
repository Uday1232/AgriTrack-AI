package com.agritrack.expert.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.UUID;

public record CreateConsultationRequest(
        @NotNull(message = "Expert ID is required")
        UUID expertId,

        UUID farmerCropId,

        @NotBlank(message = "Issue title is required")
        @Size(max = 150, message = "Issue title must be at most 150 characters")
        String issueTitle,

        @NotBlank(message = "Issue description is required")
        @Size(max = 4000, message = "Issue description must be at most 4000 characters")
        String issueDescription,

        @Size(max = 500, message = "Crop image URL must be at most 500 characters")
        String cropImageUrl,

        Instant preferredTime
) {
}
