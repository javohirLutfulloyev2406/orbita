package uz.orbita.backend.domain.data;

import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import uz.orbita.backend.domain.activity.ActivityMapper;
import uz.orbita.backend.domain.activity.ActivityService;
import uz.orbita.backend.domain.goal.GoalMapper;
import uz.orbita.backend.domain.goal.GoalService;
import uz.orbita.backend.domain.habit.HabitMapper;
import uz.orbita.backend.domain.habit.HabitService;
import uz.orbita.backend.domain.habitlog.HabitLogMapper;
import uz.orbita.backend.domain.habitlog.HabitLogService;
import uz.orbita.backend.domain.inbox.InboxItemMapper;
import uz.orbita.backend.domain.inbox.InboxItemService;
import uz.orbita.backend.domain.journal.JournalEntryMapper;
import uz.orbita.backend.domain.journal.JournalEntryService;
import uz.orbita.backend.domain.milestone.GoalMilestoneMapper;
import uz.orbita.backend.domain.milestone.GoalMilestoneService;
import uz.orbita.backend.domain.planitem.PlanItemMapper;
import uz.orbita.backend.domain.planitem.PlanItemService;
import uz.orbita.backend.domain.reflection.DailyReflectionMapper;
import uz.orbita.backend.domain.reflection.DailyReflectionService;
import uz.orbita.backend.domain.task.TaskMapper;
import uz.orbita.backend.domain.task.TaskService;

/**
 * Backs dataService.writeAll() (src/services/dataService.ts) for demo-reset,
 * clear-all and localStorage-import flows. All 10 tables are wiped and
 * reloaded for the current user in a SINGLE transaction — the five FKs that
 * cross these tables (plan_item.task_id, goal_milestone.goal_id,
 * goal.parent_goal_id, habit_log.habit_id, task.goal_id) are declared
 * DEFERRABLE INITIALLY DEFERRED in the Flyway migrations specifically so this
 * delete-everything/insert-everything sequence can run in any order without
 * tripping a constraint mid-transaction; only COMMIT validates them.
 */
@Service
public class DataReplaceAllService {

    private final TaskService taskService;
    private final PlanItemService planItemService;
    private final GoalService goalService;
    private final GoalMilestoneService milestoneService;
    private final HabitService habitService;
    private final HabitLogService habitLogService;
    private final JournalEntryService journalEntryService;
    private final DailyReflectionService dailyReflectionService;
    private final ActivityService activityService;
    private final InboxItemService inboxItemService;

    public DataReplaceAllService(TaskService taskService, PlanItemService planItemService, GoalService goalService,
                                 GoalMilestoneService milestoneService, HabitService habitService,
                                 HabitLogService habitLogService, JournalEntryService journalEntryService,
                                 DailyReflectionService dailyReflectionService, ActivityService activityService,
                                 InboxItemService inboxItemService) {
        this.taskService = taskService;
        this.planItemService = planItemService;
        this.goalService = goalService;
        this.milestoneService = milestoneService;
        this.habitService = habitService;
        this.habitLogService = habitLogService;
        this.journalEntryService = journalEntryService;
        this.dailyReflectionService = dailyReflectionService;
        this.activityService = activityService;
        this.inboxItemService = inboxItemService;
    }

    @Transactional
    public void replaceAll(UUID userId, DataReplaceAllRequest r) {
        goalService.replaceAll(userId, map(r.goals(), GoalMapper::toEntity));
        taskService.replaceAll(userId, map(r.tasks(), TaskMapper::toEntity));
        planItemService.replaceAll(userId, map(r.planItems(), PlanItemMapper::toEntity));
        milestoneService.replaceAll(userId, map(r.milestones(), GoalMilestoneMapper::toEntity));
        habitService.replaceAll(userId, map(r.habits(), HabitMapper::toEntity));
        habitLogService.replaceAll(userId, map(r.habitLogs(), HabitLogMapper::toEntity));
        journalEntryService.replaceAll(userId, map(r.journal(), JournalEntryMapper::toEntity));
        dailyReflectionService.replaceAll(userId, map(r.reflections(), DailyReflectionMapper::toEntity));
        activityService.replaceAll(userId, map(r.activities(), ActivityMapper::toEntity));
        inboxItemService.replaceAll(userId, map(r.inbox(), InboxItemMapper::toEntity));
    }

    private static <REQ, ENT> List<ENT> map(List<REQ> requests, java.util.function.Function<REQ, ENT> mapper) {
        return requests == null ? List.of() : requests.stream().map(mapper).toList();
    }
}
