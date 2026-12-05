package uz.orbita.backend.it;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.time.ZonedDateTime;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.dao.DataIntegrityViolationException;
import uz.orbita.backend.common.BadRequestException;
import uz.orbita.backend.common.CategoryId;
import uz.orbita.backend.common.ConflictException;
import uz.orbita.backend.common.NotFoundException;
import uz.orbita.backend.common.Priority;
import uz.orbita.backend.domain.task.Task;
import uz.orbita.backend.domain.task.TaskRepository;
import uz.orbita.backend.domain.task.TaskStatus;
import uz.orbita.backend.domain.task.TimeBlock;
import uz.orbita.backend.domain.timesession.TimeSession;
import uz.orbita.backend.domain.timesession.TimeSessionDailyPoint;
import uz.orbita.backend.domain.timesession.TimeSessionRepository;
import uz.orbita.backend.domain.timesession.TimeSessionResponse;
import uz.orbita.backend.domain.timesession.TimeSessionService;
import uz.orbita.backend.domain.timesession.TimeSessionStatus;
import uz.orbita.backend.domain.timesession.TimeSessionSummary;
import uz.orbita.backend.domain.user.User;
import uz.orbita.backend.domain.user.UserRepository;

/**
 * Real-Postgres coverage of the timer lifecycle, concurrency, isolation and
 * timezone-aware aggregation. Uses a {@link MutableClock} test bean (see
 * {@link ClockConfig}) so "now" is fully controlled — timezone-boundary
 * assertions would otherwise be flaky depending on the wall-clock hour the
 * suite happens to run at.
 */
@Import(TimeSessionIT.ClockConfig.class)
class TimeSessionIT extends AbstractIT {

    @TestConfiguration
    static class ClockConfig {
        // Named distinctly from the production "clock" bean (OrbitaBackendApplication)
        // to avoid a bean-name collision; @Primary makes autowiring prefer this one.
        @Bean
        @Primary
        Clock mutableClock() {
            return new MutableClock();
        }
    }

    static final class MutableClock extends Clock {
        private volatile Instant instant = Instant.now();

        void set(Instant instant) { this.instant = instant; }

        @Override public ZoneId getZone() { return ZoneOffset.UTC; }
        @Override public Clock withZone(ZoneId zone) { return this; }
        @Override public Instant instant() { return instant; }
    }

    @Autowired TimeSessionService service;
    @Autowired TimeSessionRepository timeSessionRepository;
    @Autowired TaskRepository taskRepository;
    @Autowired UserRepository userRepository;
    @Autowired Clock clock;

    private MutableClock clock() { return (MutableClock) clock; }

    private User newUser(String email) {
        User u = new User();
        u.setId(UUID.randomUUID());
        u.setCreatedAt(Instant.now());
        u.setGoogleSub("sub-" + UUID.randomUUID());
        u.setEmail(email);
        return userRepository.save(u);
    }

    private Task newTask(User owner) {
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
        return taskRepository.save(t);
    }

    private TimeSession rawRunningSession(User owner, Task task, Instant startedAt) {
        TimeSession s = new TimeSession();
        s.setId(UUID.randomUUID());
        s.setUserId(owner.getId());
        s.setTaskId(task.getId());
        s.setStartedAt(startedAt);
        s.setLastResumedAt(startedAt);
        s.setAccumulatedSeconds(0);
        s.setStatus(TimeSessionStatus.RUNNING);
        s.setCreatedAt(startedAt);
        s.setUpdatedAt(startedAt);
        return s;
    }

    private TimeSession rawCompletedSession(User owner, Task task, Instant startedAt, long seconds) {
        Instant endedAt = startedAt.plusSeconds(seconds);
        TimeSession s = new TimeSession();
        s.setId(UUID.randomUUID());
        s.setUserId(owner.getId());
        s.setTaskId(task.getId());
        s.setStartedAt(startedAt);
        s.setEndedAt(endedAt);
        s.setAccumulatedSeconds(seconds);
        s.setStatus(TimeSessionStatus.COMPLETED);
        s.setCreatedAt(startedAt);
        s.setUpdatedAt(endedAt);
        return s;
    }

    @Test
    void fullLifecycleExcludesPausedTimeFromAccumulatedDuration() {
        User user = newUser("lifecycle@example.com");
        Task task = newTask(user);
        Instant t0 = Instant.parse("2026-03-10T08:00:00Z");
        clock().set(t0);

        TimeSessionResponse started = service.start(task.getId(), user.getId());
        assertThat(started.status()).isEqualTo(TimeSessionStatus.RUNNING);
        assertThat(started.elapsedSeconds()).isZero();

        clock().set(t0.plusSeconds(10));
        TimeSessionResponse paused = service.pause(started.id(), user.getId());
        assertThat(paused.status()).isEqualTo(TimeSessionStatus.PAUSED);
        assertThat(paused.accumulatedSeconds()).isEqualTo(10);
        assertThat(paused.elapsedSeconds()).isEqualTo(10);

        // 30s pass while paused — must not be counted.
        clock().set(t0.plusSeconds(40));
        TimeSessionResponse resumed = service.resume(started.id(), user.getId());
        assertThat(resumed.status()).isEqualTo(TimeSessionStatus.RUNNING);
        assertThat(resumed.accumulatedSeconds()).isEqualTo(10);

        clock().set(t0.plusSeconds(70));
        TimeSessionResponse stopped = service.stop(started.id(), user.getId());
        assertThat(stopped.status()).isEqualTo(TimeSessionStatus.COMPLETED);
        assertThat(stopped.accumulatedSeconds()).isEqualTo(40); // 10 + 30, not 70
        assertThat(stopped.elapsedSeconds()).isEqualTo(40);

        assertThat(timeSessionRepository.findById(started.id())).isPresent();
    }

    @Test
    void zeroDurationSessionIsDeletedRatherThanPersisted() {
        User user = newUser("zero-duration@example.com");
        Task task = newTask(user);
        Instant now = Instant.parse("2026-03-10T09:00:00Z");
        clock().set(now);

        TimeSessionResponse started = service.start(task.getId(), user.getId());
        TimeSessionResponse stopped = service.stop(started.id(), user.getId());

        assertThat(stopped.accumulatedSeconds()).isZero();
        assertThat(timeSessionRepository.findById(started.id())).isEmpty();
    }

    @Test
    void onlyOneOfManyParallelStartRequestsSucceeds() throws InterruptedException {
        User user = newUser("parallel-start@example.com");
        Task task = newTask(user);
        clock().set(Instant.now());

        int attempts = 5;
        ExecutorService pool = Executors.newFixedThreadPool(attempts);
        CountDownLatch ready = new CountDownLatch(attempts);
        CountDownLatch go = new CountDownLatch(1);
        AtomicInteger successes = new AtomicInteger();
        AtomicInteger rejections = new AtomicInteger();

        try {
            for (int i = 0; i < attempts; i++) {
                pool.submit(() -> {
                    ready.countDown();
                    try {
                        go.await();
                        service.start(task.getId(), user.getId());
                        successes.incrementAndGet();
                    } catch (ConflictException | DataIntegrityViolationException e) {
                        rejections.incrementAndGet();
                    } catch (InterruptedException e) {
                        Thread.currentThread().interrupt();
                    }
                });
            }
            ready.await();
            go.countDown();
            pool.shutdown();
            assertThat(pool.awaitTermination(30, TimeUnit.SECONDS)).isTrue();
        } finally {
            pool.shutdownNow();
        }

        assertThat(successes.get()).isEqualTo(1);
        assertThat(rejections.get()).isEqualTo(attempts - 1);
        assertThat(timeSessionRepository.findFirstByUserIdAndStatusIn(user.getId(),
                List.of(TimeSessionStatus.RUNNING, TimeSessionStatus.PAUSED))).isPresent();
    }

    @Test
    void databaseRejectsASecondActiveSessionForTheSameUser() {
        User user = newUser("db-constraint@example.com");
        Task task = newTask(user);
        Instant now = Instant.now();
        timeSessionRepository.saveAndFlush(rawRunningSession(user, task, now));

        assertThatThrownBy(() -> timeSessionRepository.saveAndFlush(rawRunningSession(user, task, now)))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void aUserCannotControlAnotherUsersTimer() {
        User owner = newUser("owner@example.com");
        User intruder = newUser("intruder@example.com");
        Task task = newTask(owner);
        clock().set(Instant.now());
        TimeSessionResponse started = service.start(task.getId(), owner.getId());

        assertThatThrownBy(() -> service.pause(started.id(), intruder.getId()))
                .isInstanceOf(NotFoundException.class);
    }

    @Test
    void startingATimerOnAnotherUsersTaskIsRejected() {
        User owner = newUser("task-owner@example.com");
        User other = newUser("other-user@example.com");
        Task task = newTask(owner);

        assertThatThrownBy(() -> service.start(task.getId(), other.getId()))
                .isInstanceOf(NotFoundException.class);
    }

    @Test
    void startingATimerOnACompletedTaskIsBlocked() {
        User user = newUser("completed-task@example.com");
        Task task = newTask(user);
        task.setStatus(TaskStatus.COMPLETED);
        taskRepository.save(task);

        assertThatThrownBy(() -> service.start(task.getId(), user.getId()))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    void invalidLifecycleTransitionsAreRejected() {
        User user = newUser("invalid-transitions@example.com");
        Task task = newTask(user);
        Instant t0 = Instant.parse("2026-03-11T08:00:00Z");
        clock().set(t0);
        TimeSessionResponse started = service.start(task.getId(), user.getId());

        assertThatThrownBy(() -> service.resume(started.id(), user.getId())).isInstanceOf(ConflictException.class);

        clock().set(t0.plusSeconds(5));
        service.pause(started.id(), user.getId());
        assertThatThrownBy(() -> service.pause(started.id(), user.getId())).isInstanceOf(ConflictException.class);

        clock().set(t0.plusSeconds(10));
        service.stop(started.id(), user.getId());
        assertThatThrownBy(() -> service.stop(started.id(), user.getId())).isInstanceOf(ConflictException.class);
        assertThatThrownBy(() -> service.pause(started.id(), user.getId())).isInstanceOf(ConflictException.class);
        assertThatThrownBy(() -> service.resume(started.id(), user.getId())).isInstanceOf(ConflictException.class);
    }

    @Test
    void summaryBucketsTodaySecondsByTheRequestedTimeZoneNotUtc() {
        User user = newUser("tz-summary@example.com");
        Task task = newTask(user);
        ZoneId tashkent = ZoneId.of("Asia/Tashkent"); // UTC+5, no DST
        Instant fixedNow = Instant.parse("2026-06-15T12:00:00Z"); // 2026-06-15T17:00 in Tashkent
        clock().set(fixedNow);

        // Local midnight+30s in Tashkent on 2026-06-15 == 2026-06-14T19:00:30Z.
        Instant startedAt = ZonedDateTime.of(2026, 6, 15, 0, 0, 30, 0, tashkent).toInstant();
        timeSessionRepository.saveAndFlush(rawCompletedSession(user, task, startedAt, 600));

        TimeSessionSummary tashkentSummary = service.summary(user.getId(), tashkent);
        TimeSessionSummary utcSummary = service.summary(user.getId(), ZoneOffset.UTC);

        assertThat(tashkentSummary.todaySeconds()).isEqualTo(600);
        assertThat(utcSummary.todaySeconds()).isZero(); // still "yesterday" (2026-06-14) in UTC

        assertThat(tashkentSummary.taskTotals()).hasSize(1);
        assertThat(tashkentSummary.taskTotals().get(0).todaySeconds()).isEqualTo(600);
        assertThat(tashkentSummary.taskTotals().get(0).seconds()).isEqualTo(600);
    }

    @Test
    void dailyBreakdownBucketsByTheRequestedTimeZoneNotUtc() {
        User user = newUser("tz-daily@example.com");
        Task task = newTask(user);
        ZoneId tashkent = ZoneId.of("Asia/Tashkent");
        Instant fixedNow = Instant.parse("2026-06-15T12:00:00Z");
        clock().set(fixedNow);

        Instant startedAt = ZonedDateTime.of(2026, 6, 15, 0, 0, 30, 0, tashkent).toInstant();
        timeSessionRepository.saveAndFlush(rawCompletedSession(user, task, startedAt, 600));

        List<TimeSessionDailyPoint> tashkentDaily = service.daily(user.getId(), tashkent, 7);
        List<TimeSessionDailyPoint> utcDaily = service.daily(user.getId(), ZoneOffset.UTC, 7);

        assertThat(tashkentDaily).filteredOn(p -> p.date().equals(java.time.LocalDate.of(2026, 6, 15)))
                .extracting(TimeSessionDailyPoint::seconds).containsExactly(600L);
        assertThat(utcDaily).filteredOn(p -> p.date().equals(java.time.LocalDate.of(2026, 6, 14)))
                .extracting(TimeSessionDailyPoint::seconds).containsExactly(600L);
        assertThat(utcDaily).filteredOn(p -> p.date().equals(java.time.LocalDate.of(2026, 6, 15)))
                .extracting(TimeSessionDailyPoint::seconds).containsExactly(0L);
    }

    @Test
    void resolveZoneRejectsAnUnrecognizedTimeZoneString() {
        assertThatThrownBy(() -> TimeSessionService.resolveZone("Not/A_Real_Zone"))
                .isInstanceOf(BadRequestException.class);
        assertThat(TimeSessionService.resolveZone(null)).isEqualTo(ZoneOffset.UTC);
        assertThat(TimeSessionService.resolveZone("")).isEqualTo(ZoneOffset.UTC);
        assertThat(TimeSessionService.resolveZone("Asia/Tashkent")).isEqualTo(ZoneId.of("Asia/Tashkent"));
    }
}
