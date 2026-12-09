package com.agritrack.expert.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CompleteConsultationRequest(
        @NotBlank(message = "Advice notes are required")
        @Size(max = 4000, message = "Advice notes must be at most 4000 characters")
        String adviceNotes,

        @Size(max = 4000, message = "Recommended actions must be at most 4000 characters")
        String recommendedActions
) {
}
