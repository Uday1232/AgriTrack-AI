package com.agritrack.auth.dto;

public record AuthResponse(
        String accessToken,
        String tokenType,
        long expiresInMs,
        UserSummary user
) {
    public static AuthResponse bearer(String accessToken, long expiresInMs, UserSummary user) {
        return new AuthResponse(accessToken, "Bearer", expiresInMs, user);
    }
}
