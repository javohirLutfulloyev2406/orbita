package uz.orbita.backend.domain.planitem;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record PlanItemCreateRequest(
        UUID id,
        Instant createdAt,
        UUID taskId,
        LocalDate date,
        String startTime,
        String endTime,
        @JsonProperty("order") Long order,
        @JsonProperty("isMainFocus") Boolean isMainFocus,
        PlanItemState state,
        LocalDate movedTo,
        LocalDate movedFrom
) {
}
