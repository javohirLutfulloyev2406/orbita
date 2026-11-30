package uz.orbita.backend.domain.data;

import java.util.List;
import uz.orbita.backend.domain.activity.ActivityCreateRequest;
import uz.orbita.backend.domain.goal.GoalCreateRequest;
import uz.orbita.backend.domain.habit.HabitCreateRequest;
import uz.orbita.backend.domain.habitlog.HabitLogCreateRequest;
import uz.orbita.backend.domain.inbox.InboxItemCreateRequest;
import uz.orbita.backend.domain.journal.JournalEntryCreateRequest;
import uz.orbita.backend.domain.milestone.GoalMilestoneCreateRequest;
import uz.orbita.backend.domain.planitem.PlanItemCreateRequest;
import uz.orbita.backend.domain.reflection.DailyReflectionCreateRequest;
import uz.orbita.backend.domain.task.TaskCreateRequest;

/**
 * Mirrors the frontend's OrbitaData shape (src/types/index.ts) exactly, so
 * dataService.exportBundle()/importBundle() can be sent here wholesale. All
 * 10 collections are replaced for the current user in ONE transaction — see
 * DataReplaceAllService for why a per-collection replaceAll loop is unsafe
 * here (FK ordering across tasks/plan_items/goals/milestones/habits/habit_logs).
 */
public record DataReplaceAllRequest(
        List<TaskCreateRequest> tasks,
        List<PlanItemCreateRequest> planItems,
        List<GoalCreateRequest> goals,
        List<GoalMilestoneCreateRequest> milestones,
        List<HabitCreateRequest> habits,
        List<HabitLogCreateRequest> habitLogs,
        List<JournalEntryCreateRequest> journal,
        List<DailyReflectionCreateRequest> reflections,
        List<ActivityCreateRequest> activities,
        List<InboxItemCreateRequest> inbox
) {
}
