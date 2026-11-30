package uz.orbita.backend.domain.reflection;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record DailyReflectionResponse(
        UUID id,
        Instant createdAt,
        Instant updatedAt,
        LocalDate date,
        Mood mood,
        int energyLevel,
        String biggestAchievement,
        String improvement,
        String lessonLearned,
        String tomorrowFocus
) {
}
