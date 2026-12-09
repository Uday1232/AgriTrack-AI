package com.agritrack.mandi.dto;

import com.agritrack.mandi.MandiPrice;
import com.agritrack.mandi.MandiSource;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record MandiPriceResponse(
        UUID id,
        String state,
        String district,
        String marketName,
        String commodity,
        String variety,
        String grade,
        BigDecimal minPrice,
        BigDecimal maxPrice,
        BigDecimal modalPrice,
        LocalDate arrivalDate,
        MandiSource source,
        Instant fetchedAt
) {
    public static MandiPriceResponse from(MandiPrice price) {
        return new MandiPriceResponse(
                price.getId(),
                price.getState(),
                price.getDistrict(),
                price.getMarketName(),
                price.getCommodity(),
                price.getVariety(),
                price.getGrade(),
                price.getMinPrice(),
                price.getMaxPrice(),
                price.getModalPrice(),
                price.getArrivalDate(),
                price.getSource(),
                price.getFetchedAt()
        );
    }
}
