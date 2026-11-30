package uz.orbita.backend.domain.task;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;
import uz.orbita.backend.common.CategoryId;
import uz.orbita.backend.common.Priority;

public record TaskCreateRequest(
        UUID id,
        Instant createdAt,
        Instant updatedAt,
        String title,
        String description,
        CategoryId category,
        Priority priority,
        TaskStatus status,
        LocalDate dueDate,
        Integer estimatedDuration,
        TimeBlock timeBlock,
        Boolean isMainFocus,
        UUID goalId,
        LocalDate weekStart,
        Instant completedAt
) {
}
