package com.agritrack.ai.dto;

import com.agritrack.ai.PriceTrendDirection;
import java.math.BigDecimal;

public record MarketContextSnapshot(
        String cropName,
        String state,
        String scopeLabel,
        int dayCount,
        BigDecimal avgModalPrice,
        BigDecimal minPrice,
        BigDecimal maxPrice,
        BigDecimal latestAvgModalPrice,
        BigDecimal trendPercent,
        PriceTrendDirection trendDirection,
        String summaryText
) {
}
