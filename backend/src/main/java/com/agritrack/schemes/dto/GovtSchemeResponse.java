package com.agritrack.schemes.dto;

import com.agritrack.schemes.SchemeApplicationStatus;
import com.agritrack.schemes.SchemeCategory;
import java.math.BigDecimal;
import java.util.UUID;

public record GovtSchemeResponse(
        UUID id,
        String schemeCode,
        String titleEn,
        String titleMr,
        String ministryOrDept,
        String stateScope,
        SchemeCategory category,
        String benefitSummaryEn,
        String benefitSummaryMr,
        String eligibilityCriteriaEn,
        String eligibilityCriteriaMr,
        BigDecimal maxLandAcres,
        String cropCategories,
        String documentsRequiredEn,
        String documentsRequiredMr,
        String officialPortalUrl,
        boolean eligibleForFarmer,
        String eligibilityReason,
        SchemeApplicationStatus bookmarkStatus,
        String bookmarkNotes
) {
}
