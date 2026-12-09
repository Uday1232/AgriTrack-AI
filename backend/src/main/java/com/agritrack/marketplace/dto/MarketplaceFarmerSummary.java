package com.agritrack.marketplace.dto;

import java.util.List;
import java.util.UUID;

public record MarketplaceFarmerSummary(
        UUID farmerId,
        String fullName,
        String state,
        String district,
        List<String> cropSpecialties,
        int activeCropsCount
) {
}
