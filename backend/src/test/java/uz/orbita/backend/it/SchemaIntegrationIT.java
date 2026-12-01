package uz.orbita.backend.it;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import uz.orbita.backend.common.CategoryId;
import uz.orbita.backend.common.Priority;
import uz.orbita.backend.domain.goal.Goal;
import uz.orbita.backend.domain.goal.GoalRepository;
import uz.orbita.backend.domain.goal.GoalStatus;
import uz.orbita.backend.domain.goal.GoalType;
import uz.orbita.backend.domain.habit.Habit;
import uz.orbita.backend.domain.habit.HabitFrequency;
import uz.orbita.backend.domain.habit.HabitRepository;
import uz.orbita.backend.domain.habitlog.HabitLog;
import uz.orbita.backend.domain.habitlog.HabitLogRepository;
import uz.orbita.backend.domain.planitem.PlanItem;
import uz.orbita.backend.domain.planitem.PlanItemRepository;
import uz.orbita.backend.domain.planitem.PlanItemState;
import uz.orbita.backend.domain.task.Task;
import uz.orbita.backend.domain.task.TaskRepository;
import uz.orbita.backend.domain.task.TaskStatus;
import uz.orbita.backend.domain.task.TimeBlock;
import uz.orbita.backend.domain.user.User;
import uz.orbita.backend.domain.user.UserRepository;

/** Proves the schema's user-isolation and FK behavior actually hold against real Postgres. */
class SchemaIntegrationIT extends AbstractIT {

    @Autowired UserRepository userRepository;
    @Autowired TaskRepository taskRepository;
    @Autowired PlanItemRepository planItemRepository;
    @Autowired GoalRepository goalRepository;
    @Autowired HabitRepository habitRepository;
    @Autowired HabitLogRepository habitLogRepository;

    private User newUser(String email) {
        User u = new User();
        u.setId(UUID.randomUUID());
        u.setCreatedAt(Instant.now());
        u.setGoogleSub("sub-" + UUID.randomUUID());
        u.setEmail(email);
        return userRepository.save(u);
    }

    private User newPasswordUser(String email) {
        User u = new User();
        u.setId(UUID.randomUUID());
        u.setCreatedAt(Instant.now());
        u.setEmail(email);
        u.setPasswordHash("$2a$10$irrelevantIrrelevantIrrelevantIrrelevan");
        return userRepository.save(u);
    }

    private Task newTask(User owner, UUID goalId) {
        Task t = new Task();
        t.setId(UUID.randomUUID());
        t.setCreatedAt(Instant.now());
        t.setUpdatedAt(Instant.now());
        t.setUserId(owner.getId());
        t.setTitle("A task");
        t.setDescription("");
        t.setCategory(CategoryId.work);
        t.setPriority(Priority.MEDIUM);
        t.setStatus(TaskStatus.PENDING);
        t.setTimeBlock(TimeBlock.ANYTIME);
        t.setGoalId(goalId);
        return taskRepository.save(t);
    }

    @Test
    void googleSubMustBeUniqueAcrossUsers() {
        User first = newUser("dup-sub-a@example.com");
        User second = new User();
        second.setId(UUID.randomUUID());
        second.setCreatedAt(Instant.now());
        second.setGoogleSub(first.getGoogleSub());
        second.setEmail("dup-sub-b@example.com");

        assertThatThrownBy(() -> userRepository.saveAndFlush(second))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void deletingAUserCascadesAllOwnedData() {
        User user = newUser("cascade-user@example.com");
        Task task = newTask(user, null);

        PlanItem item = new PlanItem();
        item.setId(UUID.randomUUID());
        item.setCreatedAt(Instant.now());
        item.setUserId(user.getId());
        item.setTaskId(task.getId());
        item.setDate(LocalDate.now());
        item.setOrder(1L);
        item.setState(PlanItemState.ACTIVE);
        planItemRepository.save(item);

        Habit habit = new Habit();
        habit.setId(UUID.randomUUID());
        habit.setCreatedAt(Instant.now());
        habit.setUserId(user.getId());
        habit.setTitle("Read");
        habit.setDescription("");
        habit.setCategory(CategoryId.personal);
        habit.setFrequency(HabitFrequency.DAILY);
        habit.setTargetPerWeek(7);
        habit.setIcon("📖");
        habitRepository.save(habit);

        HabitLog log = new HabitLog();
        log.setId(UUID.randomUUID());
        log.setCreatedAt(Instant.now());
        log.setUserId(user.getId());
        log.setHabitId(habit.getId());
        log.setDate(LocalDate.now());
        habitLogRepository.save(log);

        UUID userId = user.getId();
        userRepository.delete(user);
        userRepository.flush();

        assertThat(taskRepository.findAllByUserId(userId)).isEmpty();
        assertThat(planItemRepository.findAllByUserId(userId)).isEmpty();
        assertThat(habitRepository.findAllByUserId(userId)).isEmpty();
        assertThat(habitLogRepository.findAllByUserId(userId)).isEmpty();
        assertThat(userRepository.findById(userId)).isEmpty();
    }

    @Test
    void aPasswordOnlyAccountCanBeCreatedWithNoGoogleSub() {
        User user = newPasswordUser("password-only@example.com");

        User reloaded = userRepository.findById(user.getId()).orElseThrow();
        assertThat(reloaded.getGoogleSub()).isNull();
        assertThat(reloaded.getPasswordHash()).isNotNull();
    }

    @Test
    void emailMustBeUniqueAcrossUsersRegardlessOfSignInMethod() {
        newPasswordUser("dup-email@example.com");
        User second = new User();
        second.setId(UUID.randomUUID());
        second.setCreatedAt(Instant.now());
        second.setGoogleSub("sub-" + UUID.randomUUID());
        second.setEmail("dup-email@example.com"); // same email, different sign-in method

        assertThatThrownBy(() -> userRepository.saveAndFlush(second))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void aUserRowNeedsAtLeastOneCredential() {
        User orphan = new User();
        orphan.setId(UUID.randomUUID());
        orphan.setCreatedAt(Instant.now());
        orphan.setEmail("no-credential@example.com");
        // Neither googleSub nor passwordHash set.

        assertThatThrownBy(() -> userRepository.saveAndFlush(orphan))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void passwordAccountsGetTheSameCrossUserIsolationAsGoogleAccounts() {
        User userA = newPasswordUser("pw-a@example.com");
        User userB = newPasswordUser("pw-b@example.com");
        newTask(userA, null);
        newTask(userB, null);

        assertThat(taskRepository.findAllByUserId(userA.getId())).hasSize(1);
        assertThat(taskRepository.findByIdAndUserId(
                taskRepository.findAllByUserId(userA.getId()).get(0).getId(), userB.getId())).isEmpty();
    }

    @Test
    void usersOnlySeeTheirOwnTasks() {
        User userA = newUser("a@example.com");
        User userB = newUser("b@example.com");
        newTask(userA, null);
        newTask(userB, null);

        assertThat(taskRepository.findAllByUserId(userA.getId())).hasSize(1);
        assertThat(taskRepository.findAllByUserId(userB.getId())).hasSize(1);
        assertThat(taskRepository.findByIdAndUserId(
                taskRepository.findAllByUserId(userA.getId()).get(0).getId(), userB.getId())).isEmpty();
    }

    @Test
    void deletingATaskCascadesItsPlanItems() {
        User user = newUser("cascade-task@example.com");
        Task task = newTask(user, null);

        PlanItem item = new PlanItem();
        item.setId(UUID.randomUUID());
        item.setCreatedAt(Instant.now());
        item.setUserId(user.getId());
        item.setTaskId(task.getId());
        item.setDate(LocalDate.now());
        item.setOrder(1L);
        item.setState(PlanItemState.ACTIVE);
        planItemRepository.save(item);

        taskRepository.delete(task);

        assertThat(planItemRepository.findAllByUserId(user.getId())).isEmpty();
    }

    @Test
    void deletingAGoalNullsItsTasksGoalIdInsteadOfDeletingThem() {
        User user = newUser("set-null@example.com");
        Goal goal = new Goal();
        goal.setId(UUID.randomUUID());
        goal.setCreatedAt(Instant.now());
        goal.setUpdatedAt(Instant.now());
        goal.setUserId(user.getId());
        goal.setTitle("A goal");
        goal.setDescription("");
        goal.setCategory(CategoryId.personal);
        goal.setType(GoalType.YEARLY);
        goal.setPriority(Priority.MEDIUM);
        goal.setStartDate(LocalDate.now());
        goal.setTargetDate(LocalDate.now().plusMonths(1));
        goal.setStatus(GoalStatus.IN_PROGRESS);
        goalRepository.save(goal);

        Task task = newTask(user, goal.getId());

        goalRepository.delete(goal);

        Task reloaded = taskRepository.findByIdAndUserId(task.getId(), user.getId()).orElseThrow();
        assertThat(reloaded.getGoalId()).isNull();
    }

    @Test
    void habitLogsRejectADuplicateDateForTheSameHabit() {
        User user = newUser("dup-log@example.com");
        Habit habit = new Habit();
        habit.setId(UUID.randomUUID());
        habit.setCreatedAt(Instant.now());
        habit.setUserId(user.getId());
        habit.setTitle("Read");
        habit.setDescription("");
        habit.setCategory(CategoryId.personal);
        habit.setFrequency(HabitFrequency.DAILY);
        habit.setTargetPerWeek(7);
        habit.setIcon("📖");
        habitRepository.save(habit);

        LocalDate date = LocalDate.now();
        HabitLog first = new HabitLog();
        first.setId(UUID.randomUUID());
        first.setCreatedAt(Instant.now());
        first.setUserId(user.getId());
        first.setHabitId(habit.getId());
        first.setDate(date);
        habitLogRepository.saveAndFlush(first);

        HabitLog second = new HabitLog();
        second.setId(UUID.randomUUID());
        second.setCreatedAt(Instant.now());
        second.setUserId(user.getId());
        second.setHabitId(habit.getId());
        second.setDate(date);

        assertThatThrownBy(() -> habitLogRepository.saveAndFlush(second))
                .isInstanceOf(DataIntegrityViolationException.class);
    }
}
