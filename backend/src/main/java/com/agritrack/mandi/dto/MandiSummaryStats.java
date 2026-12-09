package com.agritrack.mandi.dto;

import java.math.BigDecimal;

public record MandiSummaryStats(
        BigDecimal avgModalPrice,
        MandiMarketHighlight highestMarket,
        MandiMarketHighlight lowestMarket
) {
}
