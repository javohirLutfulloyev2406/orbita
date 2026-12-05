package uz.orbita.backend.domain.timesession;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record TimeSessionSummary(
        long todaySeconds,
        long weekSeconds,
        long monthSeconds,
        List<TaskTimeSummary> taskTotals,
        long sessionCount,
        Instant serverTime
) {
    public record TaskTimeSummary(UUID taskId, long seconds, long todaySeconds, long sessionCount) {}
}
