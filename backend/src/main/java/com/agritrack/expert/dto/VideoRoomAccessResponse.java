package com.agritrack.expert.dto;

import java.time.Instant;
import java.util.UUID;

public record VideoRoomAccessResponse(
        UUID consultationId,
        String videoRoomId,
        String jitsiDomain,
        String participantDisplayName,
        String participantRole,
        String issueTitle,
        Instant scheduledTime,
        LinkedCropSummary linkedCrop
) {
}
