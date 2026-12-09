package com.agritrack.expert.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record ExpertProfileResponse(
        UUID id,
        UUID userId,
        String fullName,
        String email,
        String state,
        String district,
        String specialization,
        String qualification,
        int experienceYears,
        String languagesSpoken,
        String bio,
        List<String> availableSlots,
        boolean isAcceptingRequests,
        boolean verified,
        BigDecimal consultationFee,
        Instant createdAt,
        Instant updatedAt
) {
}
