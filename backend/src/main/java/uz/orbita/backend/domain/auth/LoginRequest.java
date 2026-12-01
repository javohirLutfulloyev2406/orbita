package uz.orbita.backend.domain.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record LoginRequest(
        @Email(message = "must be a well-formed email address") @NotBlank String email,
        @NotBlank String password
) {
}
