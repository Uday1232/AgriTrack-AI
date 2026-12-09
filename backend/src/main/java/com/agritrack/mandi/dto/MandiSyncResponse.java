package com.agritrack.mandi.dto;

import java.time.Instant;

public record MandiSyncResponse(
        String status,
        int fetchedCount,
        int upsertedCount,
        String dataSource,
        Instant syncedAt,
        String message
) {
}
