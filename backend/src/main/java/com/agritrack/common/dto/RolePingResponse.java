package com.agritrack.common.dto;

import java.time.Instant;
import java.util.UUID;

public record RolePingResponse(
        String status,
        String role,
        UUID userId,
        Instant timestamp
) {
}
