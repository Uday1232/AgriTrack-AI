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

        @Size(max = 12000, message = "Detailed content must be at most 12000 characters")
        String contentEn,

        @Size(max = 12000, message = "Marathi detailed content must be at most 12000 characters")
        String contentMr,

        @Size(max = 2000, message = "Key takeaways must be at most 2000 characters")
        String keyTakeawaysEn,

        @Size(max = 2000, message = "Marathi key takeaways must be at most 2000 characters")
        String keyTakeawaysMr,

        @NotNull(message = "Category is required")
        AgriNewsCategory category,

        AgriNewsTargetRole targetRole
) {
    public CreateExpertAdvisoryRequest(
            String titleEn,
            String titleMr,
            String summaryEn,
            String summaryMr,
            AgriNewsCategory category,
            AgriNewsTargetRole targetRole
    ) {
        this(titleEn, titleMr, summaryEn, summaryMr, null, null, null, null, category, targetRole);
    }
}
