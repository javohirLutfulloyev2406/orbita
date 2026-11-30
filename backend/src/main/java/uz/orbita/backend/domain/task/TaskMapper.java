package uz.orbita.backend.domain.task;

import java.util.UUID;

public final class TaskMapper {

    private TaskMapper() {}

    public static Task toEntity(TaskCreateRequest r) {
        Task t = new Task();
        t.setId(r.id() != null ? r.id() : UUID.randomUUID());
        t.setCreatedAt(r.createdAt());
        t.setUpdatedAt(r.updatedAt() != null ? r.updatedAt() : r.createdAt());
        t.setTitle(r.title() != null ? r.title().trim() : null);
        t.setDescription(r.description() != null ? r.description() : "");
        t.setCategory(r.category());
        t.setPriority(r.priority());
        t.setStatus(r.status() != null ? r.status() : TaskStatus.PENDING);
        t.setDueDate(r.dueDate());
        t.setEstimatedDuration(r.estimatedDuration());
        t.setTimeBlock(r.timeBlock());
        t.setMainFocus(r.isMainFocus() != null && r.isMainFocus());
        t.setGoalId(r.goalId());
        t.setWeekStart(r.weekStart());
        t.setCompletedAt(r.completedAt());
        return t;
    }

    public static TaskResponse toResponse(Task t) {
        return new TaskResponse(
                t.getId(), t.getCreatedAt(), t.getUpdatedAt(),
                t.getTitle(), t.getDescription(), t.getCategory(), t.getPriority(), t.getStatus(),
                t.getDueDate(), t.getEstimatedDuration(), t.getTimeBlock(), t.isMainFocus(),
                t.getGoalId(), t.getWeekStart(), t.getCompletedAt()
        );
    }
}
