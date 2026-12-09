package com.agritrack.marketplace.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record FarmerTradeActionPayload(
        @NotNull(message = "Action is required")
        FarmerAction action,

        @DecimalMin(value = "0.01", message = "Counter price must be greater than 0")
        @Digits(integer = 8, fraction = 2)
        BigDecimal counterPricePerQuintal,

        @Size(max = 2000, message = "Response note must be at most 2000 characters")
        String farmerResponseNote
) {
    public enum FarmerAction {
        ACCEPT,
        COUNTER,
        REJECT
    }
}
