package com.agritrack.farmer.dto;

import java.util.List;

public record FarmerCropsListResponse(
        FarmerCropSummaryResponse summary,
        List<CropResponse> crops
) {
}
