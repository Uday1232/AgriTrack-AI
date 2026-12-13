package com.agritrack.mandi.dto;

import com.agritrack.mandi.PriceAlert;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record PriceAlertResponse(
        UUID id,
        String commodity,
        String state,
        String district,
        BigDecimal targetModalPrice,
        boolean active,
        Instant lastTriggeredAt,
        Instant createdAt
) {
    public static PriceAlertResponse from(PriceAlert entity) {
        return new PriceAlertResponse(
                entity.getId(),
                entity.getCommodity(),
                entity.getState(),
                entity.getDistrict(),
                entity.getTargetModalPrice(),
                entity.isActive(),
                entity.getLastTriggeredAt(),
                entity.getCreatedAt()
        );
    }
}
