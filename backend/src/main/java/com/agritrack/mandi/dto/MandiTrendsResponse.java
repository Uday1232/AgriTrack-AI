package com.agritrack.mandi.dto;

import java.util.List;

public record MandiTrendsResponse(
        String commodity,
        String state,
        List<MandiTrendPoint> points
) {
}
