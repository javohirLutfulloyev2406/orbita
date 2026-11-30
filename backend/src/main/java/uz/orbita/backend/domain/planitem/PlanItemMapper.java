package uz.orbita.backend.domain.planitem;

import java.util.UUID;

public final class PlanItemMapper {

    private PlanItemMapper() {}

    public static PlanItem toEntity(PlanItemCreateRequest r) {
        PlanItem p = new PlanItem();
        p.setId(r.id() != null ? r.id() : UUID.randomUUID());
        p.setCreatedAt(r.createdAt());
        p.setTaskId(r.taskId());
        p.setDate(r.date());
        p.setStartTime(r.startTime());
        p.setEndTime(r.endTime());
        p.setOrder(r.order() != null ? r.order() : System.currentTimeMillis());
        p.setMainFocus(r.isMainFocus() != null && r.isMainFocus());
        p.setState(r.state() != null ? r.state() : PlanItemState.ACTIVE);
        p.setMovedTo(r.movedTo());
        p.setMovedFrom(r.movedFrom());
        return p;
    }

    public static PlanItemResponse toResponse(PlanItem p) {
        return new PlanItemResponse(
                p.getId(), p.getCreatedAt(), p.getTaskId(), p.getDate(), p.getStartTime(), p.getEndTime(),
                p.getOrder(), p.isMainFocus(), p.getState(), p.getMovedTo(), p.getMovedFrom()
        );
    }
}
