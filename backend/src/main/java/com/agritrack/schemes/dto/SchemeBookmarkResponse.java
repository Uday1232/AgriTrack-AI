package com.agritrack.schemes.dto;

import com.agritrack.schemes.SchemeApplicationStatus;
import java.time.Instant;
import java.util.UUID;

public record SchemeBookmarkResponse(
        UUID schemeId,
        SchemeApplicationStatus applicationStatus,
        String notes,
        Instant updatedAt
) {
}
