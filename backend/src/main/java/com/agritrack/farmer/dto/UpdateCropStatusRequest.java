package com.agritrack.farmer.dto;

import com.agritrack.farmer.CropStatus;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;

public record UpdateCropStatusRequest(
        @NotNull(message = "Target status is required")
        CropStatus status,

        LocalDate actualHarvestDate,

        @DecimalMin(value = "0.00", message = "Actual yield cannot be negative")
        @Digits(integer = 8, fraction = 2)
        BigDecimal actualYieldQuintal,

        @DecimalMin(value = "0.00", message = "Actual cost cannot be negative")
        @Digits(integer = 10, fraction = 2)
        BigDecimal actualCost,

        @DecimalMin(value = "0.00", message = "Sale revenue cannot be negative")
        @Digits(integer = 10, fraction = 2)
        BigDecimal saleRevenue,

        @Size(max = 2000, message = "Notes must be at most 2000 characters")
        String notes
) {
}
