package com.agritrack.ai.dto;

public record CropScheduleMilestone(
        String stage,
        String timeframe,
        String action
) {
}
