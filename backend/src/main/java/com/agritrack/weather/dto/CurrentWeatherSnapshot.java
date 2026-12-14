package com.agritrack.weather.dto;

public record CurrentWeatherSnapshot(
        double temperatureC,
        int relativeHumidityPercent,
        double windSpeedKmh,
        int precipitationProbabilityPercent
) {
}
