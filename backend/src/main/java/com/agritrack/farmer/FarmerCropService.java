package com.agritrack.farmer;

import com.agritrack.auth.User;
import com.agritrack.auth.UserRepository;
import com.agritrack.common.exception.BadRequestException;
import com.agritrack.common.exception.ResourceNotFoundException;
import com.agritrack.farmer.dto.CreateCropRequest;
import com.agritrack.farmer.dto.CropResponse;
import com.agritrack.farmer.dto.FarmerCropSummaryResponse;
import com.agritrack.farmer.dto.FarmerCropsListResponse;
import com.agritrack.farmer.dto.UpdateCropRequest;
import com.agritrack.farmer.dto.UpdateCropStatusRequest;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Business logic for farmer-owned crop lifecycle, history, and profit summaries.
 */
@Service
public class FarmerCropService {

    private final FarmerCropRepository farmerCropRepository;
    private final UserRepository userRepository;

    public FarmerCropService(FarmerCropRepository farmerCropRepository, UserRepository userRepository) {
        this.farmerCropRepository = farmerCropRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public CropResponse createCrop(UUID farmerId, CreateCropRequest request) {
        User farmer = userRepository.findById(farmerId)
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated farmer profile was not found."));

        FarmerCrop crop = new FarmerCrop();
        crop.setFarmerId(farmerId);
        crop.setStatus(CropStatus.PLANNED);
        applyBaseFields(
                crop,
                request.cropName(),
                request.variety(),
                request.areaAcres(),
                request.soilType(),
                request.irrigationType(),
                resolveLocationField(request.state(), farmer.getState(), "State"),
                resolveLocationField(request.district(), farmer.getDistrict(), "District"),
                request.sowingDate(),
                request.expectedHarvestDate(),
                request.expectedYieldQuintal(),
                request.estimatedCost(),
                request.notes()
        );

        return CropResponse.from(farmerCropRepository.save(crop));
    }

    @Transactional(readOnly = true)
    public FarmerCropsListResponse listCrops(UUID farmerId, CropStatus statusFilter) {
        List<FarmerCrop> allCrops = farmerCropRepository.findAllByFarmerIdOrderByCreatedAtDesc(farmerId);
        FarmerCropSummaryResponse summary = computeSummary(allCrops);

        List<FarmerCrop> visibleCrops = statusFilter == null
                ? allCrops
                : farmerCropRepository.findAllByFarmerIdAndStatusOrderByCreatedAtDesc(farmerId, statusFilter);

        List<CropResponse> responses = visibleCrops.stream()
                .map(CropResponse::from)
                .toList();

        return new FarmerCropsListResponse(summary, responses);
    }

    @Transactional(readOnly = true)
    public CropResponse getCrop(UUID farmerId, UUID cropId) {
        return CropResponse.from(findOwnedCrop(farmerId, cropId));
    }

    @Transactional
    public CropResponse updateCrop(UUID farmerId, UUID cropId, UpdateCropRequest request) {
        FarmerCrop crop = findOwnedCrop(farmerId, cropId);

        applyBaseFields(
                crop,
                request.cropName(),
                request.variety(),
                request.areaAcres(),
                request.soilType(),
                request.irrigationType(),
                resolveLocationField(request.state(), crop.getState(), "State"),
                resolveLocationField(request.district(), crop.getDistrict(), "District"),
                request.sowingDate(),
                request.expectedHarvestDate(),
                request.expectedYieldQuintal(),
                request.estimatedCost(),
                request.notes()
        );
        crop.setActualHarvestDate(request.actualHarvestDate());
        crop.setActualYieldQuintal(request.actualYieldQuintal());
        crop.setActualCost(request.actualCost());
        crop.setSaleRevenue(request.saleRevenue());

        return CropResponse.from(farmerCropRepository.save(crop));
    }

    @Transactional
    public CropResponse updateCropStatus(UUID farmerId, UUID cropId, UpdateCropStatusRequest request) {
        FarmerCrop crop = findOwnedCrop(farmerId, cropId);
        CropStatus currentStatus = crop.getStatus();
        CropStatus targetStatus = request.status();

        if (!currentStatus.canTransitionTo(targetStatus)) {
            throw new BadRequestException(
                    "Invalid crop status transition from " + currentStatus + " to " + targetStatus + "."
            );
        }

        crop.setStatus(targetStatus);

        if (request.actualHarvestDate() != null) {
            crop.setActualHarvestDate(request.actualHarvestDate());
        } else if (targetStatus == CropStatus.HARVESTED && crop.getActualHarvestDate() == null) {
            crop.setActualHarvestDate(LocalDate.now());
        }

        if (request.actualYieldQuintal() != null) {
            crop.setActualYieldQuintal(request.actualYieldQuintal());
        }
        if (request.actualCost() != null) {
            crop.setActualCost(request.actualCost());
        }
        if (request.saleRevenue() != null) {
            crop.setSaleRevenue(request.saleRevenue());
        }
        if (request.notes() != null) {
            crop.setNotes(trimToNull(request.notes()));
        }

        return CropResponse.from(farmerCropRepository.save(crop));
    }

    @Transactional
    public void deleteCrop(UUID farmerId, UUID cropId) {
        FarmerCrop crop = findOwnedCrop(farmerId, cropId);
        farmerCropRepository.delete(crop);
    }

    private FarmerCrop findOwnedCrop(UUID farmerId, UUID cropId) {
        return farmerCropRepository.findByIdAndFarmerId(cropId, farmerId)
                .orElseThrow(() -> new ResourceNotFoundException("Crop not found."));
    }

    private void applyBaseFields(
            FarmerCrop crop,
            String cropName,
            String variety,
            BigDecimal areaAcres,
            String soilType,
            String irrigationType,
            String state,
            String district,
            LocalDate sowingDate,
            LocalDate expectedHarvestDate,
            BigDecimal expectedYieldQuintal,
            BigDecimal estimatedCost,
            String notes
    ) {
        crop.setCropName(cropName.trim());
        crop.setVariety(trimToNull(variety));
        crop.setAreaAcres(areaAcres);
        crop.setSoilType(trimToNull(soilType));
        crop.setIrrigationType(trimToNull(irrigationType));
        crop.setState(state);
        crop.setDistrict(district);
        crop.setSowingDate(sowingDate);
        crop.setExpectedHarvestDate(expectedHarvestDate);
        crop.setExpectedYieldQuintal(expectedYieldQuintal);
        crop.setEstimatedCost(estimatedCost);
        crop.setNotes(trimToNull(notes));
    }

    private FarmerCropSummaryResponse computeSummary(List<FarmerCrop> crops) {
        int totalCrops = crops.size();
        int activeCropsCount = 0;
        int harvestedCount = 0;
        BigDecimal activeAreaAcres = zeroAmount();
        BigDecimal totalCost = zeroAmount();
        BigDecimal totalRevenue = zeroAmount();

        for (FarmerCrop crop : crops) {
            if (crop.getStatus() == CropStatus.HARVESTED) {
                harvestedCount++;
            } else {
                activeCropsCount++;
                if (crop.getAreaAcres() != null) {
                    activeAreaAcres = activeAreaAcres.add(crop.getAreaAcres());
                }
            }

            if (crop.getActualCost() != null) {
                totalCost = totalCost.add(crop.getActualCost());
            }
            if (crop.getSaleRevenue() != null) {
                totalRevenue = totalRevenue.add(crop.getSaleRevenue());
            }
        }

        BigDecimal netProfitLoss = totalRevenue.subtract(totalCost);
        return new FarmerCropSummaryResponse(
                totalCrops,
                activeCropsCount,
                activeAreaAcres,
                harvestedCount,
                totalCost,
                totalRevenue,
                netProfitLoss
        );
    }

    private BigDecimal zeroAmount() {
        return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
    }

    private String resolveLocationField(String requested, String fallback, String fieldLabel) {
        String trimmedRequest = trimToNull(requested);
        if (trimmedRequest != null) {
            return trimmedRequest;
        }
        String trimmedFallback = trimToNull(fallback);
        if (trimmedFallback != null) {
            return trimmedFallback;
        }
        throw new BadRequestException(fieldLabel + " is required when not set on farmer profile.");
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
