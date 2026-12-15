package com.agritrack.schemes;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "govt_schemes")
public class GovtScheme {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "scheme_code", nullable = false, unique = true, length = 64)
    private String schemeCode;

    @Column(name = "title_en", nullable = false, length = 200)
    private String titleEn;

    @Column(name = "title_mr", nullable = false, length = 200)
    private String titleMr;

    @Column(name = "ministry_or_dept", nullable = false, length = 160)
    private String ministryOrDept;

    @Column(name = "state_scope", nullable = false, length = 80)
    private String stateScope;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private SchemeCategory category;

    @Column(name = "benefit_summary_en", nullable = false, columnDefinition = "TEXT")
    private String benefitSummaryEn;

    @Column(name = "benefit_summary_mr", nullable = false, columnDefinition = "TEXT")
    private String benefitSummaryMr;

    @Column(name = "eligibility_criteria_en", nullable = false, columnDefinition = "TEXT")
    private String eligibilityCriteriaEn;

    @Column(name = "eligibility_criteria_mr", nullable = false, columnDefinition = "TEXT")
    private String eligibilityCriteriaMr;

    @Column(name = "max_land_acres", precision = 10, scale = 2)
    private BigDecimal maxLandAcres;

    @Column(name = "crop_categories", nullable = false, length = 200)
    private String cropCategories;

    @Column(name = "documents_required_en", nullable = false, columnDefinition = "TEXT")
    private String documentsRequiredEn;

    @Column(name = "documents_required_mr", nullable = false, columnDefinition = "TEXT")
    private String documentsRequiredMr;

    @Column(name = "official_portal_url", nullable = false, length = 500)
    private String officialPortalUrl;

    @Column(name = "is_active", nullable = false)
    private boolean active = true;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    public UUID getId() {
        return id;
    }

    public String getSchemeCode() {
        return schemeCode;
    }

    public String getTitleEn() {
        return titleEn;
    }

    public String getTitleMr() {
        return titleMr;
    }

    public String getMinistryOrDept() {
        return ministryOrDept;
    }

    public String getStateScope() {
        return stateScope;
    }

    public SchemeCategory getCategory() {
        return category;
    }

    public String getBenefitSummaryEn() {
        return benefitSummaryEn;
    }

    public String getBenefitSummaryMr() {
        return benefitSummaryMr;
    }

    public String getEligibilityCriteriaEn() {
        return eligibilityCriteriaEn;
    }

    public String getEligibilityCriteriaMr() {
        return eligibilityCriteriaMr;
    }

    public BigDecimal getMaxLandAcres() {
        return maxLandAcres;
    }

    public String getCropCategories() {
        return cropCategories;
    }

    public String getDocumentsRequiredEn() {
        return documentsRequiredEn;
    }

    public String getDocumentsRequiredMr() {
        return documentsRequiredMr;
    }

    public String getOfficialPortalUrl() {
        return officialPortalUrl;
    }

    public boolean isActive() {
        return active;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
