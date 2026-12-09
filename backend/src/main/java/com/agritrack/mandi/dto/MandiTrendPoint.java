package com.agritrack.mandi.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record MandiTrendPoint(
        LocalDate date,
        BigDecimal avgModalPrice,
        BigDecimal minPrice,
        BigDecimal maxPrice,
        long marketCount
) {
}
