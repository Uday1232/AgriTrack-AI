package com.agritrack.weather;

import com.agritrack.auth.AuthenticatedUser;
import com.agritrack.weather.dto.DistrictOptionResponse;
import com.agritrack.weather.dto.WeatherAdvisoryResponse;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Endpoints for hyper-local weather spraying windows and supported Indian agricultural districts.
 */
@RestController
@RequestMapping("/api/v1/weather")
@PreAuthorize("isAuthenticated()")
public class WeatherController {

    private final WeatherAdvisoryService weatherAdvisoryService;

    public WeatherController(WeatherAdvisoryService weatherAdvisoryService) {
        this.weatherAdvisoryService = weatherAdvisoryService;
    }

    @GetMapping("/advisory")
    public WeatherAdvisoryResponse getAdvisory(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam(required = false) String state,
            @RequestParam(required = false) String district
    ) {
        return weatherAdvisoryService.getAdvisory(user.getId(), state, district);
    }

    @GetMapping("/districts")
    public List<DistrictOptionResponse> listDistricts() {
        return weatherAdvisoryService.listSupportedDistricts();
    }
}
