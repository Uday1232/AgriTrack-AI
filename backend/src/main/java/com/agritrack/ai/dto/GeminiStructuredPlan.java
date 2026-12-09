package com.agritrack.ai.dto;

import com.agritrack.ai.PriceTrendDirection;
import java.math.BigDecimal;
import java.util.List;

public record GeminiStructuredPlan(
        BigDecimal predictedMinPrice,
        BigDecimal predictedMaxPrice,
        BigDecimal predictedModalPrice,
        PriceTrendDirection priceTrendDirection,
        String bestSellingWindow,
        String advisorySummary,
        List<CropScheduleMilestone> schedule,
        List<String> riskAlerts
) {
}
