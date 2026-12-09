package com.agritrack.marketplace;

import com.agritrack.auth.AuthenticatedUser;
import com.agritrack.farmer.CropStatus;
import com.agritrack.marketplace.dto.BuyerCounterActionPayload;
import com.agritrack.marketplace.dto.CreateTradeRequestPayload;
import com.agritrack.marketplace.dto.FarmerTradeActionPayload;
import com.agritrack.marketplace.dto.MarketplaceFarmerSummary;
import com.agritrack.marketplace.dto.MarketplaceListingResponse;
import com.agritrack.marketplace.dto.TradeRequestResponse;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST endpoints for buyer harvest discovery, production demand requests, and trade negotiation.
 */
@RestController
@RequestMapping("/api/v1")
public class MarketplaceController {

    private final MarketplaceService marketplaceService;

    public MarketplaceController(MarketplaceService marketplaceService) {
        this.marketplaceService = marketplaceService;
    }

    @GetMapping("/marketplace/listings")
    @PreAuthorize("hasRole('BUYER')")
    public List<MarketplaceListingResponse> listHarvestListings(
            @RequestParam(required = false) String crop,
            @RequestParam(required = false) String state,
            @RequestParam(required = false) String district,
            @RequestParam(required = false) CropStatus status
    ) {
        return marketplaceService.listHarvestListings(
                trimToNull(crop),
                trimToNull(state),
                trimToNull(district),
                status
        );
    }

    @GetMapping("/marketplace/farmers")
    @PreAuthorize("hasRole('BUYER')")
    public List<MarketplaceFarmerSummary> listFarmers(
            @RequestParam(required = false) String state,
            @RequestParam(required = false) String district,
            @RequestParam(required = false) String search
    ) {
        return marketplaceService.listFarmers(
                trimToNull(state),
                trimToNull(district),
                trimToNull(search)
        );
    }

    @PostMapping("/buyer/requests")
    @PreAuthorize("hasRole('BUYER')")
    @ResponseStatus(HttpStatus.CREATED)
    public TradeRequestResponse createTradeRequest(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody CreateTradeRequestPayload payload
    ) {
        return marketplaceService.createTradeRequest(user.getId(), payload);
    }

    @GetMapping("/buyer/requests")
    @PreAuthorize("hasRole('BUYER')")
    public List<TradeRequestResponse> listBuyerRequests(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam(required = false) TradeRequestType type,
            @RequestParam(required = false) TradeRequestStatus status
    ) {
        return marketplaceService.listBuyerRequests(user.getId(), type, status);
    }

    @PatchMapping("/buyer/requests/{id}/respond")
    @PreAuthorize("hasRole('BUYER')")
    public TradeRequestResponse respondAsBuyer(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @Valid @RequestBody BuyerCounterActionPayload payload
    ) {
        return marketplaceService.respondAsBuyer(user.getId(), id, payload);
    }

    @GetMapping("/farmer/requests")
    @PreAuthorize("hasRole('FARMER')")
    public List<TradeRequestResponse> listFarmerRequests(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam(required = false) TradeRequestType type,
            @RequestParam(required = false) TradeRequestStatus status
    ) {
        return marketplaceService.listFarmerRequests(user.getId(), type, status);
    }

    @PatchMapping("/farmer/requests/{id}/decision")
    @PreAuthorize("hasRole('FARMER')")
    public TradeRequestResponse decideAsFarmer(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @Valid @RequestBody FarmerTradeActionPayload payload
    ) {
        return marketplaceService.decideAsFarmer(user.getId(), id, payload);
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
