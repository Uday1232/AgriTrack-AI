package com.agritrack.news.dto;

import com.agritrack.news.AgriNewsCategory;
import com.agritrack.news.AgriNewsTargetRole;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateExpertAdvisoryRequest(
        @NotBlank(message = "English title is required")
        @Size(max = 300, message = "Title must be at most 300 characters")
        String titleEn,

        @Size(max = 300, message = "Marathi title must be at most 300 characters")
        String titleMr,

        @NotBlank(message = "English summary is required")
        @Size(max = 4000, message = "Summary must be at most 4000 characters")
        String summaryEn,

        @Size(max = 4000, message = "Marathi summary must be at most 4000 characters")
        String summaryMr,

        @NotNull(message = "Category is required")
        AgriNewsCategory category,

        AgriNewsTargetRole targetRole
) {
}
