package com.agritrack.weather.dto;

public record DailyForecastItem(
        String dateIso,
        double tempMaxC,
        double tempMinC,
        int maxPrecipitationProbabilityPercent,
        double maxWindSpeedKmh
) {
}
