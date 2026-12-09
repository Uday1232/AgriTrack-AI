package com.agritrack.mandi.dto;

import java.math.BigDecimal;

public record MandiMarketHighlight(
        String marketName,
        String district,
        String state,
        String commodity,
        BigDecimal modalPrice
) {
}
