package com.agritrack.weather.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record WeatherAdvisoryResponse(
        String state,
        String district,
        BigDecimal latitude,
        BigDecimal longitude,
        String dataSource,
        SprayVerdict sprayVerdict,
        String bestSprayingWindow,
        String sprayReason,
        String irrigationAdvice,
        String fungalRiskAlert,
        CurrentWeatherSnapshot current,
        List<HourlySprayWindow> hourlyForecast,
        List<DailyForecastItem> dailyForecast,
        Instant fetchedAt
) {
}
