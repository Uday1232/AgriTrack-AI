package com.agritrack.mandi.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record CreatePriceAlertRequest(
        @NotBlank(message = "Commodity is required")
        @Size(max = 100, message = "Commodity must be at most 100 characters")
        String commodity,

        @Size(max = 80, message = "State must be at most 80 characters")
        String state,

        @Size(max = 80, message = "District must be at most 80 characters")
        String district,

        @NotNull(message = "Target modal price is required")
        @DecimalMin(value = "1.00", message = "Target modal price must be at least 1.00")
        @Digits(integer = 10, fraction = 2)
        BigDecimal targetModalPrice
) {
}
