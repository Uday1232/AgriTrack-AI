package com.agritrack.expert.dto;

import com.agritrack.expert.ConsultationStatus;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;

public record ConsultationDecisionRequest(
        @NotNull(message = "Decision status is required")
        ConsultationStatus decision,

        Instant scheduledTime
) {
}
