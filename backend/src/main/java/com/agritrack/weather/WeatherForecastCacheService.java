package com.agritrack.weather;

import com.agritrack.mandi.MandiConfig;
import com.agritrack.weather.OpenMeteoClient.DailyBlock;
import com.agritrack.weather.OpenMeteoClient.HourlyBlock;
import com.agritrack.weather.OpenMeteoClient.OpenMeteoPayload;
import com.agritrack.weather.dto.CurrentWeatherSnapshot;
import com.agritrack.weather.dto.DailyForecastItem;
import com.agritrack.weather.dto.HourlySprayWindow;
import com.agritrack.weather.dto.SprayVerdict;
import com.agritrack.weather.dto.WeatherAdvisoryResponse;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;

/**
 * Fetches, caches (Caffeine 30m), and computes spraying/irrigation advisories for a resolved coordinate.
 */
@Service
public class WeatherForecastCacheService {

    private static final Logger log = LoggerFactory.getLogger(WeatherForecastCacheService.class);
    private static final ZoneId IST = ZoneId.of("Asia/Kolkata");
    private static final DateTimeFormatter HOUR_FMT = DateTimeFormatter.ofPattern("HH:mm");

    private final OpenMeteoClient openMeteoClient;

    public WeatherForecastCacheService(OpenMeteoClient openMeteoClient) {
        this.openMeteoClient = openMeteoClient;
    }

    @Cacheable(
            cacheNames = MandiConfig.CACHE_WEATHER_ADVISORIES,
            key = "#state.toLowerCase() + ':' + #district.toLowerCase()",
            unless = "#result.dataSource() == 'FALLBACK'"
    )
    public WeatherAdvisoryResponse getCachedAdvisory(
            String state,
            String district,
            BigDecimal latitude,
            BigDecimal longitude
    ) {
        try {
            OpenMeteoPayload payload = openMeteoClient.fetchForecast(latitude, longitude);
            return buildFromOpenMeteo(state, district, latitude, longitude, payload);
        } catch (Exception ex) {
            log.warn("Open-Meteo weather fetch failed for {}, {} ({}); serving fallback forecast.",
                    district, state, ex.getMessage());
            return buildFallbackAdvisory(state, district, latitude, longitude);
        }
    }

    private WeatherAdvisoryResponse buildFromOpenMeteo(
            String state,
            String district,
            BigDecimal latitude,
            BigDecimal longitude,
            OpenMeteoPayload payload
    ) {
        var c = payload.current();
        CurrentWeatherSnapshot current = new CurrentWeatherSnapshot(
                round1(valueOr(c.temperature2m(), 28.0)),
                valueOr(c.relativeHumidity2m(), 55),
                round1(valueOr(c.windSpeed10m(), 8.0)),
                valueOr(c.precipitationProbability(), 10)
        );

        List<HourlySprayWindow> hourly = parseHourly(payload.hourly());
        List<DailyForecastItem> daily = parseDaily(payload.daily());

        return composeAdvisory(state, district, latitude, longitude, "LIVE_OPEN_METEO", current, hourly, daily);
    }

    private WeatherAdvisoryResponse buildFallbackAdvisory(
            String state,
            String district,
            BigDecimal latitude,
            BigDecimal longitude
    ) {
        CurrentWeatherSnapshot current = new CurrentWeatherSnapshot(27.5, 58, 8.5, 10);
        LocalDateTime startHour = LocalDateTime.now(IST).withMinute(0).withSecond(0).withNano(0);
        List<HourlySprayWindow> hourly = new ArrayList<>(48);
        for (int i = 0; i < 48; i++) {
            LocalDateTime slot = startHour.plusHours(i);
            int hour = slot.getHour();
            double temp = (hour >= 11 && hour <= 16) ? 31.0 : (hour >= 6 && hour <= 10 ? 24.5 : 22.0);
            int humidity = (hour >= 6 && hour <= 9) ? 68 : (hour >= 12 && hour <= 17 ? 45 : 72);
            double wind = (hour >= 12 && hour <= 17) ? 11.0 : 7.5;
            int rainProb = 10;
            hourly.add(new HourlySprayWindow(
                    slot.toString(),
                    temp,
                    humidity,
                    rainProb,
                    wind,
                    evaluateSprayVerdict(temp, humidity, wind, rainProb)
            ));
        }

        LocalDate today = LocalDate.now(IST);
        List<DailyForecastItem> daily = new ArrayList<>(5);
        for (int d = 0; d < 5; d++) {
            daily.add(new DailyForecastItem(today.plusDays(d).toString(), 32.0, 19.5, 15, 12.0));
        }

        return composeAdvisory(state, district, latitude, longitude, "FALLBACK", current, hourly, daily);
    }

    private WeatherAdvisoryResponse composeAdvisory(
            String state,
            String district,
            BigDecimal latitude,
            BigDecimal longitude,
            String dataSource,
            CurrentWeatherSnapshot current,
            List<HourlySprayWindow> hourly,
            List<DailyForecastItem> daily
    ) {
        SprayVerdict verdict = evaluateSprayVerdict(
                current.temperatureC(),
                current.relativeHumidityPercent(),
                current.windSpeedKmh(),
                current.precipitationProbabilityPercent()
        );

        String sprayReason = buildSprayReason(verdict, current);
        String bestWindow = findBestSprayingWindow(hourly);
        String irrigationAdvice = buildIrrigationAdvice(current, hourly);
        String fungalAlert = buildFungalRiskAlert(current, hourly);

        return new WeatherAdvisoryResponse(
                state,
                district,
                latitude,
                longitude,
                dataSource,
                verdict,
                bestWindow,
                sprayReason,
                irrigationAdvice,
                fungalAlert,
                current,
                hourly,
                daily,
                Instant.now()
        );
    }

    public static SprayVerdict evaluateSprayVerdict(
            double tempC,
            int humidityPct,
            double windKmh,
            int precipProbPct
    ) {
        if (precipProbPct >= 45 || windKmh > 18.0 || tempC >= 37.0) {
            return SprayVerdict.AVOID;
        }
        if (precipProbPct >= 20 || windKmh > 12.0 || humidityPct > 85 || tempC >= 33.0) {
            return SprayVerdict.CAUTION;
        }
        return SprayVerdict.OPTIMAL;
    }

    private String buildSprayReason(SprayVerdict verdict, CurrentWeatherSnapshot c) {
        return switch (verdict) {
            case AVOID -> {
                if (c.precipitationProbabilityPercent() >= 45) {
                    yield "High rain probability (" + c.precipitationProbabilityPercent() + "%) risks spray wash-off.";
                }
                if (c.windSpeedKmh() > 18.0) {
                    yield "Strong wind (" + c.windSpeedKmh() + " km/h) causes heavy chemical drift.";
                }
                yield "High temperature (" + c.temperatureC() + "°C) accelerates evaporation and leaf scorch.";
            }
            case CAUTION -> {
                if (c.windSpeedKmh() > 12.0) {
                    yield "Moderate breeze (" + c.windSpeedKmh() + " km/h); use low-drift nozzles near field borders.";
                }
                if (c.precipitationProbabilityPercent() >= 20) {
                    yield "Scattered shower chance (" + c.precipitationProbabilityPercent() + "%); monitor sky before mixing.";
                }
                yield "Elevated heat or humidity right now; early morning or late afternoon is safer.";
            }
            case OPTIMAL -> "Calm wind (" + c.windSpeedKmh() + " km/h) and dry conditions favor uniform droplet coverage.";
        };
    }

    private String findBestSprayingWindow(List<HourlySprayWindow> hourly) {
        if (hourly.isEmpty()) {
            return "06:00 – 09:00 IST";
        }
        int bestIdx = -1;
        for (int i = 0; i < hourly.size(); i++) {
            HourlySprayWindow slot = hourly.get(i);
            if (slot.verdict() != SprayVerdict.OPTIMAL) {
                continue;
            }
            LocalDateTime dt = parseIsoLocal(slot.timeIso());
            if (dt != null && ((dt.getHour() >= 6 && dt.getHour() <= 10) || (dt.getHour() >= 16 && dt.getHour() <= 18))) {
                bestIdx = i;
                break;
            }
            if (bestIdx == -1) {
                bestIdx = i;
            }
        }

        if (bestIdx == -1) {
            for (int i = 0; i < hourly.size(); i++) {
                if (hourly.get(i).verdict() == SprayVerdict.CAUTION) {
                    bestIdx = i;
                    break;
                }
            }
        }

        if (bestIdx == -1) {
            return "Delay spraying until rain and gusts subside";
        }

        LocalDateTime start = parseIsoLocal(hourly.get(bestIdx).timeIso());
        if (start == null) {
            return hourly.get(bestIdx).timeIso();
        }
        LocalDateTime end = start.plusHours(2);
        String dayPrefix = start.toLocalDate().equals(LocalDate.now(IST))
                ? "Today "
                : (start.toLocalDate().equals(LocalDate.now(IST).plusDays(1)) ? "Tomorrow " : start.toLocalDate() + " ");
        return dayPrefix + start.format(HOUR_FMT) + " – " + end.format(HOUR_FMT);
    }

    private String buildIrrigationAdvice(CurrentWeatherSnapshot current, List<HourlySprayWindow> hourly) {
        int maxRain48h = hourly.stream()
                .mapToInt(HourlySprayWindow::precipitationProbabilityPercent)
                .max()
                .orElse(current.precipitationProbabilityPercent());
        if (maxRain48h >= 50) {
            return "Hold or reduce irrigation — significant rain likelihood (" + maxRain48h + "%) over the next 48 hours.";
        }
        if (current.temperatureC() >= 33.0) {
            return "Schedule drip irrigation before 09:00 AM or after 05:00 PM to reduce evaporation loss.";
        }
        return "Maintain normal irrigation schedule based on soil moisture depth.";
    }

    private String buildFungalRiskAlert(CurrentWeatherSnapshot current, List<HourlySprayWindow> hourly) {
        boolean sustainedHighHumidity = current.relativeHumidityPercent() >= 80
                || hourly.stream().limit(24).filter(h -> h.relativeHumidityPercent() >= 82).count() >= 6;
        if (sustainedHighHumidity) {
            return "Elevated fungal & blight risk (humidity ≥ 80%). Inspect lower leaves for purple blotch or downy mildew.";
        }
        return "Low fungal pressure — ambient humidity remains within normal field bounds.";
    }

    private List<HourlySprayWindow> parseHourly(HourlyBlock block) {
        if (block == null || block.time() == null) {
            return List.of();
        }
        int count = Math.min(block.time().size(), 48);
        List<HourlySprayWindow> items = new ArrayList<>(count);
        for (int i = 0; i < count; i++) {
            double temp = round1(listVal(block.temperature2m(), i, 26.0));
            int hum = listVal(block.relativeHumidity2m(), i, 55);
            int rain = listVal(block.precipitationProbability(), i, 10);
            double wind = round1(listVal(block.windSpeed10m(), i, 8.0));
            items.add(new HourlySprayWindow(
                    block.time().get(i),
                    temp,
                    hum,
                    rain,
                    wind,
                    evaluateSprayVerdict(temp, hum, wind, rain)
            ));
        }
        return items;
    }

    private List<DailyForecastItem> parseDaily(DailyBlock block) {
        if (block == null || block.time() == null) {
            return List.of();
        }
        int count = Math.min(block.time().size(), 5);
        List<DailyForecastItem> items = new ArrayList<>(count);
        for (int i = 0; i < count; i++) {
            items.add(new DailyForecastItem(
                    block.time().get(i),
                    round1(listVal(block.temperature2mMax(), i, 31.0)),
                    round1(listVal(block.temperature2mMin(), i, 20.0)),
                    listVal(block.precipitationProbabilityMax(), i, 15),
                    round1(listVal(block.windSpeed10mMax(), i, 12.0))
            ));
        }
        return items;
    }

    private LocalDateTime parseIsoLocal(String iso) {
        try {
            return LocalDateTime.parse(iso);
        } catch (Exception ex) {
            return null;
        }
    }

    private double round1(double v) {
        return Math.round(v * 10.0) / 10.0;
    }

    private double valueOr(Double v, double def) {
        return v != null ? v : def;
    }

    private int valueOr(Integer v, int def) {
        return v != null ? v : def;
    }

    private double listVal(List<Double> list, int idx, double def) {
        if (list == null || idx >= list.size() || list.get(idx) == null) return def;
        return list.get(idx);
    }

    private int listVal(List<Integer> list, int idx, int def) {
        if (list == null || idx >= list.size() || list.get(idx) == null) return def;
        return list.get(idx);
    }
}
