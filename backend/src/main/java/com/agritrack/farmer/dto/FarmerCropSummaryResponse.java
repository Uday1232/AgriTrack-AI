package com.agritrack.farmer.dto;

import java.math.BigDecimal;

public record FarmerCropSummaryResponse(
        int totalCrops,
        int activeCropsCount,
        BigDecimal activeAreaAcres,
        int harvestedCount,
        BigDecimal totalCost,
        BigDecimal totalRevenue,
        BigDecimal netProfitLoss
) {
}
