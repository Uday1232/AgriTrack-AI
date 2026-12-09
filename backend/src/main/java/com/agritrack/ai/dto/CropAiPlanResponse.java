package com.agritrack.ai.dto;

import com.agritrack.ai.AiGenerationSource;
import com.agritrack.ai.PriceTrendDirection;
import com.agritrack.auth.LanguagePreference;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record CropAiPlanResponse(
        UUID id,
        UUID cropId,
        LanguagePreference language,
        String modelName,
        AiGenerationSource generationSource,
        BigDecimal predictedMinPrice,
        BigDecimal predictedMaxPrice,
        BigDecimal predictedModalPrice,
        PriceTrendDirection priceTrendDirection,
        String bestSellingWindow,
        BigDecimal estimatedRevenue,
        BigDecimal estimatedNetProfit,
        String advisorySummary,
        List<CropScheduleMilestone> schedule,
        List<String> riskAlerts,
        String marketContextSummary,
        Instant generatedAt
) {
}
