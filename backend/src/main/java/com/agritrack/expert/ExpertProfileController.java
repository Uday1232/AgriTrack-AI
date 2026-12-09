package com.agritrack.expert;

import com.agritrack.auth.AuthenticatedUser;
import com.agritrack.expert.dto.ExpertProfileResponse;
import com.agritrack.expert.dto.ExpertSummaryResponse;
import com.agritrack.expert.dto.UpsertExpertProfileRequest;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Endpoints for browsing verified experts and managing the logged-in expert's profile.
 */
@RestController
@RequestMapping("/api/v1")
public class ExpertProfileController {

    private final ExpertProfileService expertProfileService;

    public ExpertProfileController(ExpertProfileService expertProfileService) {
        this.expertProfileService = expertProfileService;
    }

    @GetMapping("/experts")
    @PreAuthorize("hasAnyRole('FARMER', 'EXPERT', 'BUYER')")
    public List<ExpertSummaryResponse> listExperts(
            @RequestParam(required = false) String specialization,
            @RequestParam(required = false) String search
    ) {
        return expertProfileService.listAcceptingExperts(specialization, search);
    }

    @GetMapping("/expert/profile")
    @PreAuthorize("hasRole('EXPERT')")
    public ExpertProfileResponse getMyProfile(@AuthenticationPrincipal AuthenticatedUser user) {
        return expertProfileService.getMyProfile(user.getId());
    }

    @PutMapping("/expert/profile")
    @PreAuthorize("hasRole('EXPERT')")
    public ExpertProfileResponse upsertMyProfile(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody UpsertExpertProfileRequest request
    ) {
        return expertProfileService.upsertMyProfile(user.getId(), request);
    }
}
