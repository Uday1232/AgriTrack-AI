package com.agritrack.farmer.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;

public record UpdateCropRequest(
        @NotBlank(message = "Crop name is required")
        @Size(max = 100, message = "Crop name must be at most 100 characters")
        String cropName,

        @Size(max = 100, message = "Variety must be at most 100 characters")
        String variety,

        @NotNull(message = "Area in acres is required")
        @DecimalMin(value = "0.01", message = "Area in acres must be greater than 0")
        @Digits(integer = 6, fraction = 2)
        BigDecimal areaAcres,

        @Size(max = 80, message = "Soil type must be at most 80 characters")
        String soilType,

        @Size(max = 80, message = "Irrigation type must be at most 80 characters")
        String irrigationType,

        @Size(max = 80, message = "State must be at most 80 characters")
        String state,

        @Size(max = 80, message = "District must be at most 80 characters")
        String district,

        LocalDate sowingDate,

        LocalDate expectedHarvestDate,

        LocalDate actualHarvestDate,

        @DecimalMin(value = "0.00", message = "Expected yield cannot be negative")
        @Digits(integer = 8, fraction = 2)
        BigDecimal expectedYieldQuintal,

        @DecimalMin(value = "0.00", message = "Actual yield cannot be negative")
        @Digits(integer = 8, fraction = 2)
        BigDecimal actualYieldQuintal,

        @DecimalMin(value = "0.00", message = "Estimated cost cannot be negative")
        @Digits(integer = 10, fraction = 2)
        BigDecimal estimatedCost,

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
