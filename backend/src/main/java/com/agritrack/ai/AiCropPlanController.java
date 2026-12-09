package com.agritrack.ai;

import com.agritrack.ai.AiCropPlanService.PlanGenerationResult;
import com.agritrack.ai.dto.CropAiPlanResponse;
import com.agritrack.auth.AuthenticatedUser;
import com.agritrack.auth.LanguagePreference;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Farmer-only endpoints for generating, retrieving, and listing persisted AI crop plans.
 */
@RestController
@RequestMapping("/api/v1/farmer/crops/{cropId}")
@PreAuthorize("hasRole('FARMER')")
public class AiCropPlanController {

    private final AiCropPlanService aiCropPlanService;

    public AiCropPlanController(AiCropPlanService aiCropPlanService) {
        this.aiCropPlanService = aiCropPlanService;
    }

    @PostMapping("/ai-plan")
    public ResponseEntity<CropAiPlanResponse> generatePlan(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID cropId,
            @RequestParam(defaultValue = "EN") LanguagePreference lang,
            @RequestParam(defaultValue = "false") boolean force
    ) {
        PlanGenerationResult result = aiCropPlanService.generateOrGetPlan(user.getId(), cropId, lang, force);
        HttpStatus status = result.created() ? HttpStatus.CREATED : HttpStatus.OK;
        return ResponseEntity.status(status).body(result.plan());
    }

    @GetMapping("/ai-plan")
    public CropAiPlanResponse getLatestPlan(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID cropId
    ) {
        return aiCropPlanService.getLatestPlan(user.getId(), cropId);
    }

    @GetMapping("/ai-plans")
    public List<CropAiPlanResponse> listPlanHistory(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID cropId
    ) {
        return aiCropPlanService.listPlanHistory(user.getId(), cropId);
    }
}
