package uz.orbita.backend.domain.auth;

import java.time.Instant;
import java.util.UUID;
import uz.orbita.backend.domain.user.User;

public record CurrentUserResponse(
        UUID id,
        String email,
        String displayName,
        String pictureUrl,
        Instant lastLoginAt
) {
    public static CurrentUserResponse from(User user) {
        return new CurrentUserResponse(user.getId(), user.getEmail(), user.getDisplayName(), user.getPictureUrl(), user.getLastLoginAt());
    }
}
