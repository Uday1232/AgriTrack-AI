package com.agritrack.mandi;

import com.agritrack.auth.AuthenticatedUser;
import com.agritrack.mandi.dto.CreatePriceAlertRequest;
import com.agritrack.mandi.dto.PriceAlertResponse;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * Farmer-only REST endpoints for managing mandi price threshold alerts.
 */
@RestController
@RequestMapping("/api/v1/farmer/price-alerts")
@PreAuthorize("hasRole('FARMER')")
public class PriceAlertController {

    private final PriceAlertService priceAlertService;

    public PriceAlertController(PriceAlertService priceAlertService) {
        this.priceAlertService = priceAlertService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PriceAlertResponse createAlert(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody CreatePriceAlertRequest request
    ) {
        return priceAlertService.createAlert(user.getId(), request);
    }

    @GetMapping
    public List<PriceAlertResponse> listAlerts(@AuthenticationPrincipal AuthenticatedUser user) {
        return priceAlertService.listAlerts(user.getId());
    }

    @PatchMapping("/{id}/toggle")
    public PriceAlertResponse toggleAlert(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id
    ) {
        return priceAlertService.toggleAlert(user.getId(), id);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteAlert(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id
    ) {
        priceAlertService.deleteAlert(user.getId(), id);
    }
}
