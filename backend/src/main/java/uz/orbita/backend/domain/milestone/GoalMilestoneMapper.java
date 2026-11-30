package uz.orbita.backend.domain.milestone;

import java.util.UUID;

public final class GoalMilestoneMapper {

    private GoalMilestoneMapper() {}

    public static GoalMilestone toEntity(GoalMilestoneCreateRequest r) {
        GoalMilestone m = new GoalMilestone();
        m.setId(r.id() != null ? r.id() : UUID.randomUUID());
        m.setCreatedAt(r.createdAt());
        m.setGoalId(r.goalId());
        m.setTitle(r.title() != null ? r.title().trim() : null);
        m.setTargetDate(r.targetDate());
        m.setCompleted(r.completed() != null && r.completed());
        return m;
    }

    public static GoalMilestoneResponse toResponse(GoalMilestone m) {
        return new GoalMilestoneResponse(m.getId(), m.getCreatedAt(), m.getGoalId(), m.getTitle(), m.getTargetDate(), m.isCompleted());
    }
}
