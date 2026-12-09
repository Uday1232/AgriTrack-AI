package com.agritrack.marketplace;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "trade_requests")
public class TradeRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "buyer_id", nullable = false)
    private UUID buyerId;

    @Column(name = "farmer_id", nullable = false)
    private UUID farmerId;

    @Column(name = "crop_id")
    private UUID farmerCropId;

    @Enumerated(EnumType.STRING)
    @Column(name = "request_type", nullable = false, length = 25)
    private TradeRequestType requestType;

    @Column(name = "crop_name", nullable = false, length = 100)
    private String cropName;

    @Column(length = 100)
    private String variety;

    @Column(name = "quantity_quintals", nullable = false, precision = 10, scale = 2)
    private BigDecimal quantityQuintal;

    @Column(name = "offered_price_per_quintal", nullable = false, precision = 10, scale = 2)
    private BigDecimal offeredPricePerQuintal;

    @Column(name = "counter_price_per_quintal", precision = 10, scale = 2)
    private BigDecimal counterPricePerQuintal;

    @Column(name = "agreed_price_per_quintal", precision = 10, scale = 2)
    private BigDecimal agreedPricePerQuintal;

    @Column(name = "target_delivery_date")
    private LocalDate targetDeliveryDate;

    @Column(name = "message", columnDefinition = "text")
    private String buyerMessage;

    @Column(name = "farmer_reply", columnDefinition = "text")
    private String farmerResponseNote;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private TradeRequestStatus status = TradeRequestStatus.PENDING;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        if (this.createdAt == null) {
            this.createdAt = now;
        }
        this.updatedAt = now;
        if (this.status == null) {
            this.status = TradeRequestStatus.PENDING;
        }
    }

    @PreUpdate
    void onUpdate() {
        this.updatedAt = Instant.now();
    }

    public UUID getId() {
        return id;
    }

    public UUID getBuyerId() {
        return buyerId;
    }

    public void setBuyerId(UUID buyerId) {
        this.buyerId = buyerId;
    }

    public UUID getFarmerId() {
        return farmerId;
    }

    public void setFarmerId(UUID farmerId) {
        this.farmerId = farmerId;
    }

    public UUID getFarmerCropId() {
        return farmerCropId;
    }

    public void setFarmerCropId(UUID farmerCropId) {
        this.farmerCropId = farmerCropId;
    }

    public TradeRequestType getRequestType() {
        return requestType;
    }

    public void setRequestType(TradeRequestType requestType) {
        this.requestType = requestType;
    }

    public String getCropName() {
        return cropName;
    }

    public void setCropName(String cropName) {
        this.cropName = cropName;
    }

    public String getVariety() {
        return variety;
    }

    public void setVariety(String variety) {
        this.variety = variety;
    }

    public BigDecimal getQuantityQuintal() {
        return quantityQuintal;
    }

    public void setQuantityQuintal(BigDecimal quantityQuintal) {
        this.quantityQuintal = quantityQuintal;
    }

    public BigDecimal getOfferedPricePerQuintal() {
        return offeredPricePerQuintal;
    }

    public void setOfferedPricePerQuintal(BigDecimal offeredPricePerQuintal) {
        this.offeredPricePerQuintal = offeredPricePerQuintal;
    }

    public BigDecimal getCounterPricePerQuintal() {
        return counterPricePerQuintal;
    }

    public void setCounterPricePerQuintal(BigDecimal counterPricePerQuintal) {
        this.counterPricePerQuintal = counterPricePerQuintal;
    }

    public BigDecimal getAgreedPricePerQuintal() {
        return agreedPricePerQuintal;
    }

    public void setAgreedPricePerQuintal(BigDecimal agreedPricePerQuintal) {
        this.agreedPricePerQuintal = agreedPricePerQuintal;
    }

    public LocalDate getTargetDeliveryDate() {
        return targetDeliveryDate;
    }

    public void setTargetDeliveryDate(LocalDate targetDeliveryDate) {
        this.targetDeliveryDate = targetDeliveryDate;
    }

    public String getBuyerMessage() {
        return buyerMessage;
    }

    public void setBuyerMessage(String buyerMessage) {
        this.buyerMessage = buyerMessage;
    }

    public String getFarmerResponseNote() {
        return farmerResponseNote;
    }

    public void setFarmerResponseNote(String farmerResponseNote) {
        this.farmerResponseNote = farmerResponseNote;
    }

    public TradeRequestStatus getStatus() {
        return status;
    }

    public void setStatus(TradeRequestStatus status) {
        this.status = status;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
