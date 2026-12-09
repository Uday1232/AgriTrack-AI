package com.agritrack.mandi;

import com.agritrack.mandi.dto.MandiFiltersResponse;
import com.agritrack.mandi.dto.MandiPricesPageResponse;
import com.agritrack.mandi.dto.MandiSyncResponse;
import com.agritrack.mandi.dto.MandiTrendsResponse;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Endpoints for All-India mandi prices, dropdown filters, historical trends, and on-demand sync.
 */
@RestController
@RequestMapping("/api/v1/mandi")
@PreAuthorize("hasAnyRole('FARMER', 'EXPERT', 'BUYER')")
public class MandiController {

    private static final int MAX_PAGE_SIZE = 100;

    private final MandiService mandiService;
    private final MandiSyncService mandiSyncService;

    public MandiController(MandiService mandiService, MandiSyncService mandiSyncService) {
        this.mandiService = mandiService;
        this.mandiSyncService = mandiSyncService;
    }

    @GetMapping("/prices")
    public MandiPricesPageResponse getPrices(
            @RequestParam(required = false) String state,
            @RequestParam(required = false) String district,
            @RequestParam(required = false) String commodity,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
        return mandiService.getPrices(
                trimToNull(state),
                trimToNull(district),
                trimToNull(commodity),
                trimToNull(search),
                safePage,
                safeSize
        );
    }

    @GetMapping("/filters")
    public MandiFiltersResponse getFilters(@RequestParam(required = false) String state) {
        return mandiService.getFilters(trimToNull(state));
    }

    @GetMapping("/trends")
    public MandiTrendsResponse getTrends(
            @RequestParam String commodity,
            @RequestParam(required = false) String state
    ) {
        return mandiService.getTrends(trimToNull(commodity), trimToNull(state));
    }

    @PostMapping("/sync")
    public MandiSyncResponse syncPrices(
            @RequestParam(required = false) String state,
            @RequestParam(required = false) String commodity
    ) {
        return mandiSyncService.triggerManualSync(trimToNull(state), trimToNull(commodity));
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
