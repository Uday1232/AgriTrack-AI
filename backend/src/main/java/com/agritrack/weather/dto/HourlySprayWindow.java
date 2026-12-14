package com.agritrack.weather.dto;

public record HourlySprayWindow(
        String timeIso,
        double temperatureC,
        int relativeHumidityPercent,
        int precipitationProbabilityPercent,
        double windSpeedKmh,
        SprayVerdict verdict
) {
}
