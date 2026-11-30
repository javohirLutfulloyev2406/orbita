package uz.orbita.backend.domain.goal;

public final class GoalMapper {

    private GoalMapper() {}

    public static Goal toEntity(GoalCreateRequest r) {
        Goal g = new Goal();
        g.setId(r.id() != null ? r.id() : java.util.UUID.randomUUID());
        g.setCreatedAt(r.createdAt());
        g.setUpdatedAt(r.updatedAt() != null ? r.updatedAt() : r.createdAt());
        g.setTitle(r.title() != null ? r.title().trim() : null);
        g.setDescription(r.description() != null ? r.description() : "");
        g.setCategory(r.category());
        g.setType(r.type());
        g.setPriority(r.priority());
        g.setStartDate(r.startDate());
        g.setTargetDate(r.targetDate());
        g.setProgress(r.progress() != null ? r.progress() : 0);
        g.setStatus(r.status());
        g.setParentGoalId(r.parentGoalId());
        return g;
    }

    public static GoalResponse toResponse(Goal g) {
        return new GoalResponse(
                g.getId(), g.getCreatedAt(), g.getUpdatedAt(),
                g.getTitle(), g.getDescription(), g.getCategory(), g.getType(), g.getPriority(),
                g.getStartDate(), g.getTargetDate(), g.getProgress(), g.getStatus(), g.getParentGoalId()
        );
    }
}
