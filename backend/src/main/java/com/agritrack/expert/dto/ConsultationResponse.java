package com.agritrack.expert.dto;

import com.agritrack.expert.ConsultationStatus;
import java.time.Instant;
import java.util.UUID;

public record ConsultationResponse(
        UUID id,
        UUID farmerId,
        String farmerName,
        String farmerState,
        String farmerDistrict,
        UUID expertId,
        String expertName,
        String expertSpecialization,
        UUID farmerCropId,
        LinkedCropSummary linkedCrop,
        String issueTitle,
        String issueDescription,
        String cropImageUrl,
        Instant preferredTime,
        Instant scheduledTime,
        ConsultationStatus status,
        String videoRoomId,
        String adviceNotes,
        String recommendedActions,
        Instant createdAt,
        Instant updatedAt,
        boolean hasReviewedByCurrentUser
) {
}
