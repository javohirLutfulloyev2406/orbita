package uz.orbita.backend.domain.inbox;

import java.time.Instant;
import java.util.UUID;

public record InboxItemResponse(
        UUID id,
        Instant createdAt,
        String title,
        String description,
        InboxType type,
        boolean processed,
        InboxTarget processedAs
) {
}
