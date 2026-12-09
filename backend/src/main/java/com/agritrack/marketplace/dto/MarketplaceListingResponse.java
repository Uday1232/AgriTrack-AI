package com.agritrack.marketplace.dto;

import com.agritrack.farmer.CropStatus;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

public record MarketplaceListingResponse(
        UUID cropId,
        UUID farmerId,
        String farmerName,
        String state,
        String district,
        String cropName,
        String variety,
        BigDecimal areaAcres,
        BigDecimal expectedYieldQuintal,
        BigDecimal actualYieldQuintal,
        LocalDate expectedHarvestDate,
        LocalDate actualHarvestDate,
        CropStatus status
) {
}
