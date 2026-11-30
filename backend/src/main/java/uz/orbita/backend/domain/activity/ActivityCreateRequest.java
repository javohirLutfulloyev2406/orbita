package uz.orbita.backend.domain.activity;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;
import uz.orbita.backend.common.CategoryId;

public record ActivityCreateRequest(
        UUID id,
        Instant createdAt,
        String title,
        String description,
        CategoryId category,
        LocalDate date,
        Integer duration
) {
}
