package com.agritrack.weather.dto;

import java.math.BigDecimal;

public record DistrictOptionResponse(
        String state,
        String district,
        BigDecimal latitude,
        BigDecimal longitude
) {
}
