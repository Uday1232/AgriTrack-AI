package com.agritrack.auth.dto;

import com.agritrack.auth.LanguagePreference;
import com.agritrack.auth.Role;
import com.agritrack.auth.User;
import java.util.UUID;

public record UserSummary(
        UUID id,
        String fullName,
        String email,
        String phone,
        Role role,
        String state,
        String district,
        LanguagePreference preferredLanguage
) {
    public static UserSummary from(User user) {
        return new UserSummary(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getRole(),
                user.getState(),
                user.getDistrict(),
                user.getPreferredLanguage()
        );
    }
}
