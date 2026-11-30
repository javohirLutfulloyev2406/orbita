package uz.orbita.backend.domain.inbox;

import java.time.Instant;
import java.util.UUID;

public record InboxItemCreateRequest(
        UUID id,
        Instant createdAt,
        String title,
        String description,
        InboxType type,
        Boolean processed,
        InboxTarget processedAs
) {
}
