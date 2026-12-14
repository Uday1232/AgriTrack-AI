package com.agritrack.weather;

import com.agritrack.auth.User;
import com.agritrack.auth.UserRepository;
import com.agritrack.weather.dto.DistrictOptionResponse;
import com.agritrack.weather.dto.WeatherAdvisoryResponse;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Resolves farmer/user location coordinates and delegates forecast computation to the cached service.
 */
@Service
public class WeatherAdvisoryService {

    private static final String DEFAULT_STATE = "Maharashtra";
    private static final String DEFAULT_DISTRICT = "Nashik";
    private static final BigDecimal DEFAULT_LAT = new BigDecimal("20.005900");
    private static final BigDecimal DEFAULT_LON = new BigDecimal("73.790000");

    private final DistrictCoordinateRepository districtRepository;
    private final UserRepository userRepository;
    private final WeatherForecastCacheService weatherForecastCacheService;

    public WeatherAdvisoryService(
            DistrictCoordinateRepository districtRepository,
            UserRepository userRepository,
            WeatherForecastCacheService weatherForecastCacheService
    ) {
        this.districtRepository = districtRepository;
        this.userRepository = userRepository;
        this.weatherForecastCacheService = weatherForecastCacheService;
    }

    @Transactional(readOnly = true)
    public WeatherAdvisoryResponse getAdvisory(UUID userId, String requestedState, String requestedDistrict) {
        User user = userRepository.findById(userId).orElse(null);

        String targetState = trimToNull(requestedState);
        String targetDistrict = trimToNull(requestedDistrict);

        if (targetState == null && targetDistrict == null && user != null) {
            targetState = trimToNull(user.getState());
            targetDistrict = trimToNull(user.getDistrict());
        }

        DistrictCoordinate coord = resolveCoordinate(targetState, targetDistrict);
        if (coord != null) {
            return weatherForecastCacheService.getCachedAdvisory(
                    coord.getState(),
                    coord.getDistrict(),
                    coord.getLatitude(),
                    coord.getLongitude()
            );
        }

        return weatherForecastCacheService.getCachedAdvisory(
                DEFAULT_STATE,
                DEFAULT_DISTRICT,
                DEFAULT_LAT,
                DEFAULT_LON
        );
    }

    @Transactional(readOnly = true)
    public List<DistrictOptionResponse> listSupportedDistricts() {
        return districtRepository.findAllByOrderByStateAscDistrictAsc().stream()
                .map(d -> new DistrictOptionResponse(
                        d.getState(),
                        d.getDistrict(),
                        d.getLatitude(),
                        d.getLongitude()
                ))
                .toList();
    }

    private DistrictCoordinate resolveCoordinate(String state, String district) {
        if (state != null && district != null) {
            var exact = districtRepository.findFirstByStateIgnoreCaseAndDistrictIgnoreCase(state, district);
            if (exact.isPresent()) {
                return exact.get();
            }
        }
        if (district != null) {
            var byDistrict = districtRepository.findFirstByDistrictIgnoreCase(district);
            if (byDistrict.isPresent()) {
                return byDistrict.get();
            }
        }
        if (state != null) {
            var byState = districtRepository.findFirstByStateIgnoreCaseOrderByDistrictAsc(state);
            if (byState.isPresent()) {
                return byState.get();
            }
        }
        return districtRepository.findFirstByStateIgnoreCaseAndDistrictIgnoreCase(DEFAULT_STATE, DEFAULT_DISTRICT)
                .orElse(null);
    }

    private String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
