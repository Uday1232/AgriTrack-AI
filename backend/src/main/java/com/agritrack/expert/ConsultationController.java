package com.agritrack.expert;

import com.agritrack.auth.AuthenticatedUser;
import com.agritrack.expert.dto.CompleteConsultationRequest;
import com.agritrack.expert.dto.ConsultationDecisionRequest;
import com.agritrack.expert.dto.ConsultationResponse;
import com.agritrack.expert.dto.CreateConsultationRequest;
import com.agritrack.expert.dto.VideoRoomAccessResponse;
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
 * Farmer and expert consultation lifecycle endpoints plus secure Jitsi video room access.
 */
@RestController
@RequestMapping("/api/v1")
public class ConsultationController {

    private final ConsultationService consultationService;

    public ConsultationController(ConsultationService consultationService) {
        this.consultationService = consultationService;
    }

    @PostMapping("/farmer/consultations")
    @PreAuthorize("hasRole('FARMER')")
    @ResponseStatus(HttpStatus.CREATED)
    public ConsultationResponse requestConsultation(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody CreateConsultationRequest request
    ) {
        return consultationService.createConsultation(user.getId(), request);
    }

    @GetMapping("/farmer/consultations")
    @PreAuthorize("hasRole('FARMER')")
    public List<ConsultationResponse> listFarmerConsultations(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam(required = false) ConsultationStatus status
    ) {
        return consultationService.listFarmerConsultations(user.getId(), status);
    }

    @PatchMapping("/farmer/consultations/{id}/cancel")
    @PreAuthorize("hasRole('FARMER')")
    public ConsultationResponse cancelConsultation(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id
    ) {
        return consultationService.cancelConsultation(user.getId(), id);
    }

    @GetMapping("/expert/consultations")
    @PreAuthorize("hasRole('EXPERT')")
    public List<ConsultationResponse> listExpertConsultations(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam(required = false) ConsultationStatus status
    ) {
        return consultationService.listExpertConsultations(user.getId(), status);
    }

    @PatchMapping("/expert/consultations/{id}/decision")
    @PreAuthorize("hasRole('EXPERT')")
    public ConsultationResponse decideConsultation(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @Valid @RequestBody ConsultationDecisionRequest request
    ) {
        return consultationService.decideConsultation(user.getId(), id, request);
    }

    @PatchMapping("/expert/consultations/{id}/complete")
    @PreAuthorize("hasRole('EXPERT')")
    public ConsultationResponse completeConsultation(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @Valid @RequestBody CompleteConsultationRequest request
    ) {
        return consultationService.completeConsultation(user.getId(), id, request);
    }

    @GetMapping("/consultations/{id}/room")
    @PreAuthorize("hasAnyRole('FARMER', 'EXPERT')")
    public VideoRoomAccessResponse getVideoRoomAccess(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id
    ) {
        return consultationService.getVideoRoomAccess(user.getId(), id);
    }
}
