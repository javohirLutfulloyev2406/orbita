package uz.orbita.backend.domain.milestone;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record GoalMilestoneCreateRequest(
        UUID id,
        Instant createdAt,
        UUID goalId,
        String title,
        LocalDate targetDate,
        Boolean completed
) {
}
