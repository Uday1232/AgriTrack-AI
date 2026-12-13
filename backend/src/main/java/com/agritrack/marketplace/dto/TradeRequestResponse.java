package com.agritrack.marketplace.dto;

import com.agritrack.marketplace.TradeRequestStatus;
import com.agritrack.marketplace.TradeRequestType;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record TradeRequestResponse(
        UUID id,
        TradeRequestType requestType,
        TradeRequestStatus status,
        UUID buyerId,
        String buyerName,
        String buyerState,
        String buyerDistrict,
        UUID farmerId,
        String farmerName,
        String farmerState,
        String farmerDistrict,
        UUID farmerCropId,
        String cropName,
        String variety,
        BigDecimal quantityQuintal,
        BigDecimal offeredPricePerQuintal,
        BigDecimal counterPricePerQuintal,
        BigDecimal agreedPricePerQuintal,
        BigDecimal estimatedDealValue,
        LocalDate targetDeliveryDate,
        String buyerMessage,
        String farmerResponseNote,
        Instant createdAt,
        Instant updatedAt,
        boolean hasReviewedByCurrentUser
) {
}
