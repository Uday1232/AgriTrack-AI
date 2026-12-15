package com.agritrack.schemes.dto;

import java.math.BigDecimal;
import java.util.List;

public record SchemeDirectoryResponse(
        String farmerState,
        BigDecimal farmerLandAcres,
        int totalCount,
        int eligibleCount,
        int bookmarkedCount,
        List<GovtSchemeResponse> schemes
) {
}
