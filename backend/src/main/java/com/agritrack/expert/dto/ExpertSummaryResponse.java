package com.agritrack.expert.dto;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public record ExpertSummaryResponse(
        UUID userId,
        UUID profileId,
        String fullName,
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
        BigDecimal averageRating,
        long reviewCount
) {
}
