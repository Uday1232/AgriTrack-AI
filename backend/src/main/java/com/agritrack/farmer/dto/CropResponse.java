package com.agritrack.farmer.dto;

import com.agritrack.farmer.CropStatus;
import com.agritrack.farmer.FarmerCrop;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record CropResponse(
        UUID id,
        UUID farmerId,
        String cropName,
        String variety,
        BigDecimal areaAcres,
        String soilType,
        String irrigationType,
        String state,
        String district,
        LocalDate sowingDate,
        LocalDate expectedHarvestDate,
        LocalDate actualHarvestDate,
        CropStatus status,
        BigDecimal expectedYieldQuintal,
        BigDecimal actualYieldQuintal,
        BigDecimal estimatedCost,
        BigDecimal actualCost,
        BigDecimal saleRevenue,
        BigDecimal netProfit,
        String notes,
        Instant createdAt,
        Instant updatedAt
) {
    public static CropResponse from(FarmerCrop crop) {
        BigDecimal netProfit = null;
        if (crop.getActualCost() != null || crop.getSaleRevenue() != null) {
            BigDecimal revenue = crop.getSaleRevenue() != null ? crop.getSaleRevenue() : BigDecimal.ZERO;
            BigDecimal cost = crop.getActualCost() != null ? crop.getActualCost() : BigDecimal.ZERO;
            netProfit = revenue.subtract(cost);
        }

        return new CropResponse(
                crop.getId(),
                crop.getFarmerId(),
                crop.getCropName(),
                crop.getVariety(),
                crop.getAreaAcres(),
                crop.getSoilType(),
                crop.getIrrigationType(),
                crop.getState(),
                crop.getDistrict(),
                crop.getSowingDate(),
                crop.getExpectedHarvestDate(),
                crop.getActualHarvestDate(),
                crop.getStatus(),
                crop.getExpectedYieldQuintal(),
                crop.getActualYieldQuintal(),
                crop.getEstimatedCost(),
                crop.getActualCost(),
                crop.getSaleRevenue(),
                netProfit,
                crop.getNotes(),
                crop.getCreatedAt(),
                crop.getUpdatedAt()
        );
    }
}
