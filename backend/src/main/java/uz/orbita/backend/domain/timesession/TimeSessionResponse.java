package uz.orbita.backend.domain.timesession;

import java.time.Instant;
import java.util.UUID;

public record TimeSessionResponse(
        UUID id,
        UUID taskId,
        Instant startedAt,
        Instant endedAt,
        Instant pausedAt,
        long accumulatedSeconds,
        long elapsedSeconds,
        TimeSessionStatus status,
        Instant createdAt,
        Instant updatedAt,
        Instant serverTime
) {
}
