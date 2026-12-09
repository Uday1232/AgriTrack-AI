package com.agritrack.mandi.dto;

import java.time.Instant;
import java.util.List;

public record MandiPricesPageResponse(
        List<MandiPriceResponse> prices,
        int page,
        int size,
        long totalElements,
        int totalPages,
        MandiSummaryStats summary,
        Instant lastSyncedAt,
        String dataSource
) {
}
