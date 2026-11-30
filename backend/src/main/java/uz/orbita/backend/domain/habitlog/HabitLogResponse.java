package uz.orbita.backend.domain.habitlog;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record HabitLogResponse(
        UUID id,
        Instant createdAt,
        UUID habitId,
        LocalDate date,
        boolean completed,
        Instant completedAt
) {
}
