package uz.orbita.backend.domain.habitlog;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record HabitLogCreateRequest(
        UUID id,
        Instant createdAt,
        UUID habitId,
        LocalDate date,
        Boolean completed,
        Instant completedAt
) {
}
