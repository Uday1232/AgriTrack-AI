package com.agritrack.common.review.dto;

import com.agritrack.auth.Role;
import java.time.Instant;
import java.util.UUID;

public record ReviewItemResponse(
        UUID id,
        String reviewerFirstName,
        Role reviewerRole,
        int rating,
        String comment,
        Instant createdAt
) {
}
