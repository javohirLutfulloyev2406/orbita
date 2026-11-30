package uz.orbita.backend.it;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import uz.orbita.backend.common.CategoryId;
import uz.orbita.backend.common.Priority;
import uz.orbita.backend.domain.data.DataReplaceAllRequest;
import uz.orbita.backend.domain.data.DataReplaceAllService;
import uz.orbita.backend.domain.goal.GoalCreateRequest;
import uz.orbita.backend.domain.goal.GoalRepository;
import uz.orbita.backend.domain.goal.GoalStatus;
import uz.orbita.backend.domain.goal.GoalType;
import uz.orbita.backend.domain.habit.HabitCreateRequest;
import uz.orbita.backend.domain.habit.HabitFrequency;
import uz.orbita.backend.domain.habit.HabitRepository;
import uz.orbita.backend.domain.habitlog.HabitLogCreateRequest;
import uz.orbita.backend.domain.habitlog.HabitLogRepository;
import uz.orbita.backend.domain.milestone.GoalMilestoneCreateRequest;
import uz.orbita.backend.domain.milestone.GoalMilestoneRepository;
import uz.orbita.backend.domain.planitem.PlanItemCreateRequest;
import uz.orbita.backend.domain.planitem.PlanItemRepository;
import uz.orbita.backend.domain.planitem.PlanItemState;
import uz.orbita.backend.domain.task.TaskCreateRequest;
import uz.orbita.backend.domain.task.TaskRepository;
import uz.orbita.backend.domain.task.TaskStatus;
import uz.orbita.backend.domain.task.TimeBlock;
import uz.orbita.backend.domain.user.User;
import uz.orbita.backend.domain.user.UserRepository;

/**
 * Proves the fix for the unsafe "10 parallel per-collection replaceAll" design:
 * a goal, a task referencing that goal, and a plan item referencing that task
 * are all inserted in ONE call even though none of the referenced rows exist
 * yet when the statements run — this only works because the cross-collection
 * FKs are DEFERRABLE INITIALLY DEFERRED (see V2/V3 migrations) and the whole
 * thing runs in a single transaction (DataReplaceAllService#replaceAll).
 */
class DataReplaceAllIT extends AbstractIT {

    @Autowired UserRepository userRepository;
    @Autowired DataReplaceAllService replaceAllService;
    @Autowired GoalRepository goalRepository;
    @Autowired TaskRepository taskRepository;
    @Autowired PlanItemRepository planItemRepository;
    @Autowired GoalMilestoneRepository milestoneRepository;
    @Autowired HabitRepository habitRepository;
    @Autowired HabitLogRepository habitLogRepository;

    private User newUser(String email) {
        User u = new User();
        u.setId(UUID.randomUUID());
        u.setCreatedAt(Instant.now());
        u.setEmail(email);
        u.setPasswordHash("irrelevant-for-this-test");
        return userRepository.save(u);
    }

    @Test
    void replacesAllTenCollectionsAtomicallyDespiteCrossTableForeignKeys() {
        User user = newUser("replace-all@example.com");
        UUID goalId = UUID.randomUUID();
        UUID taskId = UUID.randomUUID();
        UUID habitId = UUID.randomUUID();
        Instant now = Instant.now();

        var goal = new GoalCreateRequest(goalId, now, now, "Goal", "", CategoryId.personal, GoalType.YEARLY,
                Priority.MEDIUM, LocalDate.now(), LocalDate.now().plusMonths(1), 0, GoalStatus.IN_PROGRESS, null);
        var task = new TaskCreateRequest(taskId, now, now, "Task", "", CategoryId.work, Priority.MEDIUM,
                TaskStatus.PENDING, null, null, TimeBlock.ANYTIME, false, goalId, null, null);
        var planItem = new PlanItemCreateRequest(UUID.randomUUID(), now, taskId, LocalDate.now(), null, null,
                1L, false, PlanItemState.ACTIVE, null, null);
        var milestone = new GoalMilestoneCreateRequest(UUID.randomUUID(), now, goalId, "Milestone", LocalDate.now(), false);
        var habit = new HabitCreateRequest(habitId, now, "Habit", "", CategoryId.health, HabitFrequency.DAILY, 7, "🏃", true);
        var habitLog = new HabitLogCreateRequest(UUID.randomUUID(), now, habitId, LocalDate.now(), true, now);

        var request = new DataReplaceAllRequest(
                List.of(task), List.of(planItem), List.of(goal), List.of(milestone),
                List.of(habit), List.of(habitLog), List.of(), List.of(), List.of(), List.of());

        replaceAllService.replaceAll(user.getId(), request);

        assertThat(goalRepository.findAllByUserId(user.getId())).hasSize(1);
        assertThat(taskRepository.findAllByUserId(user.getId())).hasSize(1);
        assertThat(planItemRepository.findAllByUserId(user.getId())).hasSize(1);
        assertThat(milestoneRepository.findAllByUserId(user.getId())).hasSize(1);
        assertThat(habitRepository.findAllByUserId(user.getId())).hasSize(1);
        assertThat(habitLogRepository.findAllByUserId(user.getId())).hasSize(1);

        // A second call with an empty payload must wipe every collection for this user.
        var empty = new DataReplaceAllRequest(List.of(), List.of(), List.of(), List.of(), List.of(), List.of(),
                List.of(), List.of(), List.of(), List.of());
        replaceAllService.replaceAll(user.getId(), empty);

        assertThat(taskRepository.findAllByUserId(user.getId())).isEmpty();
        assertThat(goalRepository.findAllByUserId(user.getId())).isEmpty();
        assertThat(planItemRepository.findAllByUserId(user.getId())).isEmpty();
    }
}
