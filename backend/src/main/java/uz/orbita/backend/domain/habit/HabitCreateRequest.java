package uz.orbita.backend.domain.habit;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.time.Instant;
import java.util.UUID;
import uz.orbita.backend.common.CategoryId;

public record HabitCreateRequest(
        UUID id,
        Instant createdAt,
        String title,
        String description,
        CategoryId category,
        HabitFrequency frequency,
        Integer targetPerWeek,
        String icon,
        @JsonProperty("isActive") Boolean isActive
) {
}
