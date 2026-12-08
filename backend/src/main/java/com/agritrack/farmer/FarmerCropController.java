package com.agritrack.farmer;

import com.agritrack.auth.AuthenticatedUser;
import com.agritrack.farmer.dto.CreateCropRequest;
import com.agritrack.farmer.dto.CropResponse;
import com.agritrack.farmer.dto.FarmerCropsListResponse;
import com.agritrack.farmer.dto.UpdateCropRequest;
import com.agritrack.farmer.dto.UpdateCropStatusRequest;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST endpoints for farmers to register, track, and update their crops.
 */
@RestController
@RequestMapping("/api/v1/farmer/crops")
@PreAuthorize("hasRole('FARMER')")
public class FarmerCropController {

    private final FarmerCropService farmerCropService;

    public FarmerCropController(FarmerCropService farmerCropService) {
        this.farmerCropService = farmerCropService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CropResponse createCrop(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody CreateCropRequest request
    ) {
        return farmerCropService.createCrop(user.getId(), request);
    }

    @GetMapping
    public FarmerCropsListResponse listCrops(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam(required = false) CropStatus status
    ) {
        return farmerCropService.listCrops(user.getId(), status);
    }

    @GetMapping("/{id}")
    public CropResponse getCrop(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id
    ) {
        return farmerCropService.getCrop(user.getId(), id);
    }

    @PutMapping("/{id}")
    public CropResponse updateCrop(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @Valid @RequestBody UpdateCropRequest request
    ) {
        return farmerCropService.updateCrop(user.getId(), id, request);
    }

    @PatchMapping("/{id}/status")
    public CropResponse updateCropStatus(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id,
            @Valid @RequestBody UpdateCropStatusRequest request
    ) {
        return farmerCropService.updateCropStatus(user.getId(), id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteCrop(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id
    ) {
        farmerCropService.deleteCrop(user.getId(), id);
    }
}
