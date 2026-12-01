package uz.orbita.backend.domain.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
        @Email(message = "must be a well-formed email address") @NotBlank String email,
        @Size(min = 8, message = "must be at least 8 characters") @NotBlank String password,
        @NotBlank String confirmPassword
) {
}
