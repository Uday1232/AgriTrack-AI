package com.agritrack.common.review.dto;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public record TrustSummaryResponse(
        UUID userId,
        BigDecimal averageRating,
        long totalReviews,
        List<ReviewItemResponse> recentReviews
) {
}
