package com.agritrack.news.dto;

public record NewsSyncResponse(
        int insertedCount,
        String status,
        boolean externalFeedReachable
) {
}
