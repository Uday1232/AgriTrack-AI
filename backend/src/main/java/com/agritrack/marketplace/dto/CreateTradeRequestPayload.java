package com.agritrack.marketplace.dto;

import com.agritrack.marketplace.TradeRequestType;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

public record CreateTradeRequestPayload(
        @NotNull(message = "Request type is required")
        TradeRequestType requestType,

        UUID farmerId,

        UUID farmerCropId,

        @Size(max = 100, message = "Crop name must be at most 100 characters")
        String cropName,

        @Size(max = 100, message = "Variety must be at most 100 characters")
        String variety,

        @NotNull(message = "Quantity in quintals is required")
        @DecimalMin(value = "0.01", message = "Quantity must be greater than 0")
        @Digits(integer = 8, fraction = 2)
        BigDecimal quantityQuintal,

        @NotNull(message = "Offered price per quintal is required")
        @DecimalMin(value = "0.01", message = "Offered price must be greater than 0")
        @Digits(integer = 8, fraction = 2)
        BigDecimal offeredPricePerQuintal,

        LocalDate targetDeliveryDate,

        @Size(max = 2000, message = "Message must be at most 2000 characters")
        String buyerMessage
) {
}
