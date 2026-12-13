package com.agritrack.common.review.dto;

import java.math.BigDecimal;

public record UserTrustStats(
        BigDecimal averageRating,
        long reviewCount
) {
    public static final UserTrustStats EMPTY = new UserTrustStats(BigDecimal.valueOf(0.0), 0L);
}
