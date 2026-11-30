package uz.orbita.backend.domain.goal;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;
import uz.orbita.backend.common.CategoryId;
import uz.orbita.backend.common.Priority;

public record GoalResponse(
        UUID id,
        Instant createdAt,
        Instant updatedAt,
        String title,
        String description,
        CategoryId category,
        GoalType type,
        Priority priority,
        LocalDate startDate,
        LocalDate targetDate,
        int progress,
        GoalStatus status,
        UUID parentGoalId
) {
}
