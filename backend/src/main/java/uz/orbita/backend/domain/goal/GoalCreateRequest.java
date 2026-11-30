package uz.orbita.backend.domain.goal;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;
import uz.orbita.backend.common.CategoryId;
import uz.orbita.backend.common.Priority;

/**
 * id/createdAt/updatedAt are accepted from the client (not server-generated):
 * the frontend already assigns them (crypto.randomUUID(), current/backdated
 * ISO timestamps for demo/import data) before calling create() — see
 * src/services/goalService.ts and src/services/seed.ts. The server fills in
 * sane defaults only if they're missing.
 */
public record GoalCreateRequest(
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
        Integer progress,
        GoalStatus status,
        UUID parentGoalId
) {
}
