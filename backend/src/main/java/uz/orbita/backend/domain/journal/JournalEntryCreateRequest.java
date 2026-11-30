package uz.orbita.backend.domain.journal;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import uz.orbita.backend.common.CategoryId;

public record JournalEntryCreateRequest(
        UUID id,
        Instant createdAt,
        Instant updatedAt,
        String title,
        String content,
        JournalType type,
        LocalDate date,
        List<String> tags,
        CategoryId category,
        String image
) {
}
