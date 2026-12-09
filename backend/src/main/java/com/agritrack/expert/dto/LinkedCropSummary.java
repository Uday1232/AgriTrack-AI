package com.agritrack.expert.dto;

import com.agritrack.farmer.CropStatus;
import com.agritrack.farmer.FarmerCrop;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

public record LinkedCropSummary(
        UUID id,
        String cropName,
        String variety,
        BigDecimal areaAcres,
        LocalDate sowingDate,
        CropStatus status,
        String state,
        String district
) {
    public static LinkedCropSummary from(FarmerCrop crop) {
        return new LinkedCropSummary(
                crop.getId(),
                crop.getCropName(),
                crop.getVariety(),
                crop.getAreaAcres(),
                crop.getSowingDate(),
                crop.getStatus(),
                crop.getState(),
                crop.getDistrict()
        );
    }
}
