package uz.orbita.backend.domain.milestone;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record GoalMilestoneResponse(
        UUID id,
        Instant createdAt,
        UUID goalId,
        String title,
        LocalDate targetDate,
        boolean completed
) {
}
