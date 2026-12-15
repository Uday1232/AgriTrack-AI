package com.agritrack.schemes;

import com.agritrack.auth.AuthenticatedUser;
import com.agritrack.schemes.dto.SchemeBookmarkResponse;
import com.agritrack.schemes.dto.SchemeDirectoryResponse;
import com.agritrack.schemes.dto.UpsertSchemeBookmarkRequest;
import jakarta.validation.Valid;
import java.math.BigDecimal;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST endpoints for matching government schemes and tracking farmer scheme bookmarks.
 */
@RestController
@RequestMapping("/api/v1")
public class GovtSchemeController {

    private final GovtSchemeService govtSchemeService;

    public GovtSchemeController(GovtSchemeService govtSchemeService) {
        this.govtSchemeService = govtSchemeService;
    }

    @GetMapping("/schemes")
    @PreAuthorize("isAuthenticated()")
    public SchemeDirectoryResponse listSchemes(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @RequestParam(required = false) String state,
            @RequestParam(required = false) SchemeCategory category,
            @RequestParam(required = false) BigDecimal landAcres,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "false") boolean eligibleOnly
    ) {
        return govtSchemeService.listSchemes(
                currentUser.getId(),
                state,
                category,
                landAcres,
                search,
                eligibleOnly
        );
    }

    @PutMapping("/farmer/schemes/{schemeId}/bookmark")
    @PreAuthorize("hasRole('FARMER')")
    public SchemeBookmarkResponse upsertBookmark(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable UUID schemeId,
            @Valid @RequestBody UpsertSchemeBookmarkRequest request
    ) {
        return govtSchemeService.upsertBookmark(currentUser.getId(), schemeId, request);
    }

    @DeleteMapping("/farmer/schemes/{schemeId}/bookmark")
    @PreAuthorize("hasRole('FARMER')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteBookmark(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable UUID schemeId
    ) {
        govtSchemeService.deleteBookmark(currentUser.getId(), schemeId);
    }
}
