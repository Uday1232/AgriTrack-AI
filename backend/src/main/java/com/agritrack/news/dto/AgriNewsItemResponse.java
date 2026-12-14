package com.agritrack.news.dto;

import com.agritrack.news.AgriNewsCategory;
import com.agritrack.news.AgriNewsTargetRole;
import java.time.Instant;
import java.util.UUID;

public record AgriNewsItemResponse(
        UUID id,
        String titleEn,
        String titleMr,
        String summaryEn,
        String summaryMr,
        AgriNewsCategory category,
        AgriNewsTargetRole targetRole,
        String sourceName,
        String externalUrl,
        boolean expertAdvisory,
        Instant publishedAt
) {
}
