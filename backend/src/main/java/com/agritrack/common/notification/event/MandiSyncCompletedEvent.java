package com.agritrack.common.notification.event;

import com.agritrack.mandi.AgmarknetClient.AgmarknetRecord;
import java.time.Instant;
import java.util.List;

public record MandiSyncCompletedEvent(
        List<AgmarknetRecord> syncedRecords,
        Instant syncedAt
) {
}
