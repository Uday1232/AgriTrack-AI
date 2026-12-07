package com.agritrack.auth.dto;

import com.agritrack.auth.LanguagePreference;
import com.agritrack.auth.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
        @NotBlank(message = "Full name is required")
        @Size(max = 120, message = "Full name must be at most 120 characters")
        String fullName,

        @NotBlank(message = "Email is required")
        @Email(message = "Email must be valid")
        @Size(max = 180, message = "Email must be at most 180 characters")
        String email,

        @NotBlank(message = "Password is required")
        @Size(min = 8, max = 72, message = "Password must be between 8 and 72 characters")
        String password,

        @Size(max = 20, message = "Phone number must be at most 20 characters")
        String phone,

        @NotNull(message = "Role is required")
        Role role,

        @Size(max = 80, message = "State must be at most 80 characters")
        String state,

        @Size(max = 80, message = "District must be at most 80 characters")
        String district,

        LanguagePreference preferredLanguage
) {
}
