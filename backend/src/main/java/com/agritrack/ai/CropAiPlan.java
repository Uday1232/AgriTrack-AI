package com.agritrack.ai;

import com.agritrack.auth.LanguagePreference;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "crop_ai_plans")
public class CropAiPlan {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "crop_id", nullable = false)
    private UUID cropId;

    @Column(name = "farmer_id", nullable = false)
    private UUID farmerId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 5)
    private LanguagePreference language;

    @Column(name = "model_name", nullable = false, length = 80)
    private String modelName;

    @Enumerated(EnumType.STRING)
    @Column(name = "generation_source", nullable = false, length = 20)
    private AiGenerationSource generationSource = AiGenerationSource.FALLBACK;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "plan_json", nullable = false)
    private String planJson;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "price_forecast_json", nullable = false)
    private String priceForecastJson;

    @Column(name = "predicted_min_price", precision = 10, scale = 2)
    private BigDecimal predictedMinPrice;

    @Column(name = "predicted_max_price", precision = 10, scale = 2)
    private BigDecimal predictedMaxPrice;

    @Column(name = "predicted_modal_price", precision = 10, scale = 2)
    private BigDecimal predictedModalPrice;

    @Enumerated(EnumType.STRING)
    @Column(name = "price_trend_direction", length = 15)
    private PriceTrendDirection priceTrendDirection;

    @Column(name = "best_selling_window", length = 200)
    private String bestSellingWindow;

    @Column(name = "estimated_revenue", precision = 12, scale = 2)
    private BigDecimal estimatedRevenue;

    @Column(name = "estimated_net_profit", precision = 12, scale = 2)
    private BigDecimal estimatedNetProfit;

    @Column(name = "advisory_summary", columnDefinition = "text")
    private String advisorySummary;

    @Column(name = "schedule_json", columnDefinition = "text")
    private String scheduleJson;

    @Column(name = "risk_alerts_json", columnDefinition = "text")
    private String riskAlertsJson;

    @Column(name = "mandi_context_summary", columnDefinition = "text")
    private String marketContextSummary;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant generatedAt;

    @PrePersist
    void onCreate() {
        if (this.generatedAt == null) {
            this.generatedAt = Instant.now();
        }
        if (this.generationSource == null) {
            this.generationSource = AiGenerationSource.FALLBACK;
        }
    }

    public UUID getId() {
        return id;
    }

    public UUID getCropId() {
        return cropId;
    }

    public void setCropId(UUID cropId) {
        this.cropId = cropId;
    }

    public UUID getFarmerId() {
        return farmerId;
    }

    public void setFarmerId(UUID farmerId) {
        this.farmerId = farmerId;
    }

    public LanguagePreference getLanguage() {
        return language;
    }

    public void setLanguage(LanguagePreference language) {
        this.language = language;
    }

    public String getModelName() {
        return modelName;
    }

    public void setModelName(String modelName) {
        this.modelName = modelName;
    }

    public AiGenerationSource getGenerationSource() {
        return generationSource;
    }

    public void setGenerationSource(AiGenerationSource generationSource) {
        this.generationSource = generationSource;
    }

    public String getPlanJson() {
        return planJson;
    }

    public void setPlanJson(String planJson) {
        this.planJson = planJson;
    }

    public String getPriceForecastJson() {
        return priceForecastJson;
    }

    public void setPriceForecastJson(String priceForecastJson) {
        this.priceForecastJson = priceForecastJson;
    }

    public BigDecimal getPredictedMinPrice() {
        return predictedMinPrice;
    }

    public void setPredictedMinPrice(BigDecimal predictedMinPrice) {
        this.predictedMinPrice = predictedMinPrice;
    }

    public BigDecimal getPredictedMaxPrice() {
        return predictedMaxPrice;
    }

    public void setPredictedMaxPrice(BigDecimal predictedMaxPrice) {
        this.predictedMaxPrice = predictedMaxPrice;
    }

    public BigDecimal getPredictedModalPrice() {
        return predictedModalPrice;
    }

    public void setPredictedModalPrice(BigDecimal predictedModalPrice) {
        this.predictedModalPrice = predictedModalPrice;
    }

    public PriceTrendDirection getPriceTrendDirection() {
        return priceTrendDirection;
    }

    public void setPriceTrendDirection(PriceTrendDirection priceTrendDirection) {
        this.priceTrendDirection = priceTrendDirection;
    }

    public String getBestSellingWindow() {
        return bestSellingWindow;
    }

    public void setBestSellingWindow(String bestSellingWindow) {
        this.bestSellingWindow = bestSellingWindow;
    }

    public BigDecimal getEstimatedRevenue() {
        return estimatedRevenue;
    }

    public void setEstimatedRevenue(BigDecimal estimatedRevenue) {
        this.estimatedRevenue = estimatedRevenue;
    }

    public BigDecimal getEstimatedNetProfit() {
        return estimatedNetProfit;
    }

    public void setEstimatedNetProfit(BigDecimal estimatedNetProfit) {
        this.estimatedNetProfit = estimatedNetProfit;
    }

    public String getAdvisorySummary() {
        return advisorySummary;
    }

    public void setAdvisorySummary(String advisorySummary) {
        this.advisorySummary = advisorySummary;
    }

    public String getScheduleJson() {
        return scheduleJson;
    }

    public void setScheduleJson(String scheduleJson) {
        this.scheduleJson = scheduleJson;
    }

    public String getRiskAlertsJson() {
        return riskAlertsJson;
    }

    public void setRiskAlertsJson(String riskAlertsJson) {
        this.riskAlertsJson = riskAlertsJson;
    }

    public String getMarketContextSummary() {
        return marketContextSummary;
    }

    public void setMarketContextSummary(String marketContextSummary) {
        this.marketContextSummary = marketContextSummary;
    }

    public Instant getGeneratedAt() {
        return generatedAt;
    }
}
