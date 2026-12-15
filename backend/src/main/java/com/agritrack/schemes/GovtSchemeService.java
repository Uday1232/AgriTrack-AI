package com.agritrack.schemes;

import com.agritrack.auth.Role;
import com.agritrack.auth.User;
import com.agritrack.auth.UserRepository;
import com.agritrack.common.exception.BadRequestException;
import com.agritrack.common.exception.ResourceNotFoundException;
import com.agritrack.farmer.CropStatus;
import com.agritrack.farmer.FarmerCrop;
import com.agritrack.farmer.FarmerCropRepository;
import com.agritrack.schemes.dto.GovtSchemeResponse;
import com.agritrack.schemes.dto.SchemeBookmarkResponse;
import com.agritrack.schemes.dto.SchemeDirectoryResponse;
import com.agritrack.schemes.dto.UpsertSchemeBookmarkRequest;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Matches government schemes against farmer state & cultivated landholding and manages self-tracked bookmarks.
 */
@Service
public class GovtSchemeService {

    private static final String ALL_INDIA_SCOPE = "ALL_INDIA";

    private final GovtSchemeRepository schemeRepository;
    private final FarmerSchemeBookmarkRepository bookmarkRepository;
    private final FarmerCropRepository farmerCropRepository;
    private final UserRepository userRepository;

    public GovtSchemeService(
            GovtSchemeRepository schemeRepository,
            FarmerSchemeBookmarkRepository bookmarkRepository,
            FarmerCropRepository farmerCropRepository,
            UserRepository userRepository
    ) {
        this.schemeRepository = schemeRepository;
        this.bookmarkRepository = bookmarkRepository;
        this.farmerCropRepository = farmerCropRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public SchemeDirectoryResponse listSchemes(
            UUID currentUserId,
            String stateOverride,
            SchemeCategory category,
            BigDecimal landAcresOverride,
            String search,
            boolean eligibleOnly
    ) {
        User currentUser = userRepository.findById(currentUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User account not found"));

        if (landAcresOverride != null && landAcresOverride.compareTo(BigDecimal.ZERO) < 0) {
            throw new BadRequestException("landAcres cannot be negative");
        }

        String resolvedState = resolveState(currentUser, stateOverride);
        BigDecimal resolvedLandAcres = resolveLandAcres(currentUser, landAcresOverride);
        String normalizedSearch = normalizeSearch(search);

        Map<UUID, FarmerSchemeBookmark> bookmarkBySchemeId = bookmarkRepository.findAllByFarmerId(currentUserId)
                .stream()
                .collect(Collectors.toMap(FarmerSchemeBookmark::getSchemeId, Function.identity()));

        List<GovtSchemeResponse> matched = schemeRepository.findAllByActiveTrueOrderByStateScopeAscCreatedAtAsc()
                .stream()
                .filter(scheme -> category == null || scheme.getCategory() == category)
                .filter(scheme -> matchesSearch(scheme, normalizedSearch))
                .map(scheme -> toResponse(scheme, resolvedState, resolvedLandAcres, bookmarkBySchemeId.get(scheme.getId())))
                .filter(response -> !eligibleOnly || response.eligibleForFarmer())
                .toList();

        int eligibleCount = (int) matched.stream().filter(GovtSchemeResponse::eligibleForFarmer).count();
        int bookmarkedCount = (int) matched.stream().filter(item -> item.bookmarkStatus() != null).count();

        return new SchemeDirectoryResponse(
                resolvedState,
                resolvedLandAcres,
                matched.size(),
                eligibleCount,
                bookmarkedCount,
                matched
        );
    }

    @Transactional
    public SchemeBookmarkResponse upsertBookmark(
            UUID farmerId,
            UUID schemeId,
            UpsertSchemeBookmarkRequest request
    ) {
        GovtScheme scheme = schemeRepository.findById(schemeId)
                .filter(GovtScheme::isActive)
                .orElseThrow(() -> new ResourceNotFoundException("Government scheme not found"));

        FarmerSchemeBookmark bookmark = bookmarkRepository.findByFarmerIdAndSchemeId(farmerId, scheme.getId())
                .orElseGet(() -> {
                    FarmerSchemeBookmark created = new FarmerSchemeBookmark();
                    created.setFarmerId(farmerId);
                    created.setSchemeId(scheme.getId());
                    return created;
                });

        bookmark.setApplicationStatus(request.applicationStatus());
        bookmark.setNotes(trimToNull(request.notes()));

        FarmerSchemeBookmark saved = bookmarkRepository.save(bookmark);
        return new SchemeBookmarkResponse(
                saved.getSchemeId(),
                saved.getApplicationStatus(),
                saved.getNotes(),
                saved.getUpdatedAt()
        );
    }

    @Transactional
    public void deleteBookmark(UUID farmerId, UUID schemeId) {
        FarmerSchemeBookmark bookmark = bookmarkRepository.findByFarmerIdAndSchemeId(farmerId, schemeId)
                .orElseThrow(() -> new ResourceNotFoundException("Scheme bookmark not found"));
        bookmarkRepository.delete(bookmark);
    }

    private String resolveState(User user, String stateOverride) {
        if (stateOverride != null && !stateOverride.isBlank()) {
            return stateOverride.trim();
        }
        if (user.getState() != null && !user.getState().isBlank()) {
            return user.getState().trim();
        }
        return null;
    }

    private BigDecimal resolveLandAcres(User user, BigDecimal landAcresOverride) {
        if (landAcresOverride != null) {
            return landAcresOverride.setScale(2, RoundingMode.HALF_UP);
        }
        if (user.getRole() != Role.FARMER) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }

        BigDecimal total = farmerCropRepository.findAllByFarmerIdOrderByCreatedAtDesc(user.getId())
                .stream()
                .filter(crop -> crop.getStatus() == CropStatus.PLANNED || crop.getStatus() == CropStatus.GROWING)
                .map(FarmerCrop::getAreaAcres)
                .filter(area -> area != null && area.compareTo(BigDecimal.ZERO) > 0)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return total.setScale(2, RoundingMode.HALF_UP);
    }

    private GovtSchemeResponse toResponse(
            GovtScheme scheme,
            String resolvedState,
            BigDecimal resolvedLandAcres,
            FarmerSchemeBookmark bookmark
    ) {
        EligibilityEvaluation eligibility = evaluateEligibility(scheme, resolvedState, resolvedLandAcres);
        return new GovtSchemeResponse(
                scheme.getId(),
                scheme.getSchemeCode(),
                scheme.getTitleEn(),
                scheme.getTitleMr(),
                scheme.getMinistryOrDept(),
                scheme.getStateScope(),
                scheme.getCategory(),
                scheme.getBenefitSummaryEn(),
                scheme.getBenefitSummaryMr(),
                scheme.getEligibilityCriteriaEn(),
                scheme.getEligibilityCriteriaMr(),
                scheme.getMaxLandAcres(),
                scheme.getCropCategories(),
                scheme.getDocumentsRequiredEn(),
                scheme.getDocumentsRequiredMr(),
                scheme.getOfficialPortalUrl(),
                eligibility.eligible(),
                eligibility.reason(),
                bookmark != null ? bookmark.getApplicationStatus() : null,
                bookmark != null ? bookmark.getNotes() : null
        );
    }

    private EligibilityEvaluation evaluateEligibility(
            GovtScheme scheme,
            String resolvedState,
            BigDecimal resolvedLandAcres
    ) {
        boolean isAllIndia = ALL_INDIA_SCOPE.equalsIgnoreCase(scheme.getStateScope());
        boolean stateMatches = isAllIndia
                || (resolvedState != null && scheme.getStateScope().equalsIgnoreCase(resolvedState));

        if (!stateMatches) {
            return new EligibilityEvaluation(
                    false,
                    "Restricted to " + scheme.getStateScope() + " farmers"
            );
        }

        BigDecimal maxAcres = scheme.getMaxLandAcres();
        if (maxAcres != null && resolvedLandAcres.compareTo(maxAcres) > 0) {
            return new EligibilityEvaluation(
                    false,
                    "Exceeds max land limit of " + maxAcres.toPlainString()
                            + " acres (evaluated: " + resolvedLandAcres.toPlainString() + " acres)"
            );
        }

        if (isAllIndia && maxAcres == null) {
            return new EligibilityEvaluation(true, "Open to all eligible farmers across India");
        }
        if (isAllIndia) {
            return new EligibilityEvaluation(
                    true,
                    "All-India scheme within " + maxAcres.toPlainString() + " acres ceiling"
            );
        }
        if (maxAcres == null) {
            return new EligibilityEvaluation(true, "Matches " + scheme.getStateScope() + " state eligibility");
        }
        return new EligibilityEvaluation(
                true,
                "Matches " + scheme.getStateScope() + " state & up to " + maxAcres.toPlainString() + " acres"
        );
    }

    private boolean matchesSearch(GovtScheme scheme, String search) {
        if (search == null) {
            return true;
        }
        return contains(scheme.getSchemeCode(), search)
                || contains(scheme.getTitleEn(), search)
                || contains(scheme.getTitleMr(), search)
                || contains(scheme.getMinistryOrDept(), search)
                || contains(scheme.getBenefitSummaryEn(), search)
                || contains(scheme.getBenefitSummaryMr(), search)
                || contains(scheme.getCropCategories(), search);
    }

    private boolean contains(String field, String search) {
        return field != null && field.toLowerCase(Locale.ROOT).contains(search);
    }

    private String normalizeSearch(String search) {
        if (search == null || search.isBlank()) {
            return null;
        }
        return search.trim().toLowerCase(Locale.ROOT);
    }

    private String trimToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }

    private record EligibilityEvaluation(boolean eligible, String reason) {
    }
}
