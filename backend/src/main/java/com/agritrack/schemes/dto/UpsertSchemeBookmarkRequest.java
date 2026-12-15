package com.agritrack.schemes.dto;

import com.agritrack.schemes.SchemeApplicationStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UpsertSchemeBookmarkRequest(
        @NotNull(message = "applicationStatus is required")
        SchemeApplicationStatus applicationStatus,
        @Size(max = 400, message = "notes must not exceed 400 characters")
        String notes
) {
}
