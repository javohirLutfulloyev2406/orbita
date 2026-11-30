package uz.orbita.backend.domain.habit;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.time.Instant;
import java.util.UUID;
import uz.orbita.backend.common.CategoryId;

public record HabitResponse(
        UUID id,
        Instant createdAt,
        String title,
        String description,
        CategoryId category,
        HabitFrequency frequency,
        int targetPerWeek,
        String icon,
        @JsonProperty("isActive") boolean isActive
) {
}
