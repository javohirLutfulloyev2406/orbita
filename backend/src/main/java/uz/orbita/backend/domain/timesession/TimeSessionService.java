package uz.orbita.backend.domain.timesession;

import java.time.Clock;
import java.time.DateTimeException;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Predicate;
import java.util.stream.Collectors;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import uz.orbita.backend.common.BadRequestException;
import uz.orbita.backend.common.ConflictException;
import uz.orbita.backend.common.NotFoundException;
import uz.orbita.backend.domain.task.Task;
import uz.orbita.backend.domain.task.TaskRepository;
import uz.orbita.backend.domain.task.TaskStatus;
import uz.orbita.backend.domain.user.UserRepository;

@Service
public class TimeSessionService {
    private static final List<TimeSessionStatus> ACTIVE = List.of(TimeSessionStatus.RUNNING, TimeSessionStatus.PAUSED);
    private final TimeSessionRepository sessions;
    private final TaskRepository tasks;
    private final UserRepository users;
    private final Clock clock;

    public TimeSessionService(TimeSessionRepository sessions, TaskRepository tasks, UserRepository users, Clock clock) {
        this.sessions = sessions;
        this.tasks = tasks;
        this.users = users;
        this.clock = clock;
    }

    @Transactional
    public TimeSessionResponse start(UUID taskId, UUID userId) {
        users.findLockedById(userId).orElseThrow(() -> new NotFoundException("User not found."));
        if (sessions.findFirstByUserIdAndStatusIn(userId, ACTIVE).isPresent()) {
            throw new ConflictException("You already have an active timer. Stop or pause it before starting another.");
        }
        Task task = tasks.findByIdAndUserId(taskId, userId)
                .orElseThrow(() -> new NotFoundException("Task not found."));
        if (task.getStatus() == TaskStatus.COMPLETED) {
            throw new ConflictException("A timer cannot be started for a completed task.");
        }
        Instant now = clock.instant();
        TimeSession session = new TimeSession();
        session.setId(UUID.randomUUID());
        session.setUserId(userId);
        session.setTaskId(taskId);
        session.setStartedAt(now);
        session.setLastResumedAt(now);
        session.setAccumulatedSeconds(0);
        session.setStatus(TimeSessionStatus.RUNNING);
        session.setCreatedAt(now);
        session.setUpdatedAt(now);
        try {
            return response(sessions.saveAndFlush(session), now);
        } catch (DataIntegrityViolationException e) {
            throw new ConflictException("You already have an active timer. Stop or pause it before starting another.");
        }
    }

    @Transactional
    public TimeSessionResponse pause(UUID id, UUID userId) {
        TimeSession session = ownedSession(id, userId);
        requireStatus(session, TimeSessionStatus.RUNNING, "Only a running timer can be paused.");
        Instant now = clock.instant();
        session.setAccumulatedSeconds(session.getAccumulatedSeconds() + secondsBetween(session.getLastResumedAt(), now));
        session.setLastResumedAt(null);
        session.setPausedAt(now);
        session.setStatus(TimeSessionStatus.PAUSED);
        return response(sessions.save(session), now);
    }

    @Transactional
    public TimeSessionResponse resume(UUID id, UUID userId) {
        TimeSession session = ownedSession(id, userId);
        requireStatus(session, TimeSessionStatus.PAUSED, "Only a paused timer can be resumed.");
        Instant now = clock.instant();
        session.setLastResumedAt(now);
        session.setPausedAt(null);
        session.setStatus(TimeSessionStatus.RUNNING);
        return response(sessions.save(session), now);
    }

    @Transactional
    public TimeSessionResponse stop(UUID id, UUID userId) {
        TimeSession session = ownedSession(id, userId);
        if (!ACTIVE.contains(session.getStatus())) throw new ConflictException("This timer has already been stopped.");
        Instant now = clock.instant();
        long total = session.getAccumulatedSeconds();
        if (session.getStatus() == TimeSessionStatus.RUNNING) {
            total += secondsBetween(session.getLastResumedAt(), now);
        }
        if (total <= 0) {
            sessions.delete(session);
            return new TimeSessionResponse(session.getId(), session.getTaskId(), session.getStartedAt(), now, null,
                    0, 0, TimeSessionStatus.COMPLETED, session.getCreatedAt(), now, now);
        }
        session.setAccumulatedSeconds(total);
        session.setLastResumedAt(null);
        session.setPausedAt(null);
        session.setEndedAt(now);
        session.setStatus(TimeSessionStatus.COMPLETED);
        return response(sessions.save(session), now);
    }

    @Transactional(readOnly = true)
    public TimeSessionResponse active(UUID userId) {
        Instant now = clock.instant();
        return sessions.findFirstByUserIdAndStatusIn(userId, ACTIVE).map(s -> response(s, now)).orElse(null);
    }

    @Transactional(readOnly = true)
    public List<TimeSessionResponse> forTask(UUID taskId, UUID userId) {
        tasks.findByIdAndUserId(taskId, userId).orElseThrow(() -> new NotFoundException("Task not found."));
        Instant now = clock.instant();
        return sessions.findAllByUserIdAndTaskIdOrderByStartedAtDesc(userId, taskId).stream()
                .map(s -> response(s, now)).toList();
    }

    @Transactional(readOnly = true)
    public TimeSessionSummary summary(UUID userId, ZoneId zone) {
        Instant now = clock.instant();
        List<TimeSession> all = sessions.findAllByUserIdOrderByStartedAtDesc(userId);
        LocalDate today = now.atZone(zone).toLocalDate();
        LocalDate weekStart = today.with(java.time.DayOfWeek.MONDAY);
        LocalDate monthStart = today.with(TemporalAdjusters.firstDayOfMonth());
        long todaySeconds = sum(all, now, s -> !localDate(s, zone).isBefore(today));
        long weekSeconds = sum(all, now, s -> !localDate(s, zone).isBefore(weekStart));
        long monthSeconds = sum(all, now, s -> !localDate(s, zone).isBefore(monthStart));
        Map<UUID, List<TimeSession>> byTask = all.stream().collect(Collectors.groupingBy(TimeSession::getTaskId));
        List<TimeSessionSummary.TaskTimeSummary> taskTotals = byTask.entrySet().stream()
                .map(e -> new TimeSessionSummary.TaskTimeSummary(e.getKey(),
                        e.getValue().stream().mapToLong(s -> elapsed(s, now)).sum(),
                        e.getValue().stream().filter(s -> !localDate(s, zone).isBefore(today)).mapToLong(s -> elapsed(s, now)).sum(),
                        e.getValue().size()))
                .sorted(Comparator.comparingLong(TimeSessionSummary.TaskTimeSummary::seconds).reversed()).toList();
        return new TimeSessionSummary(todaySeconds, weekSeconds, monthSeconds, taskTotals, all.size(), now);
    }

    @Transactional(readOnly = true)
    public List<TimeSessionDailyPoint> daily(UUID userId, ZoneId zone, int days) {
        Instant now = clock.instant();
        LocalDate today = now.atZone(zone).toLocalDate();
        LocalDate firstDay = today.minusDays(days - 1L);
        List<TimeSession> all = sessions.findAllByUserIdOrderByStartedAtDesc(userId);
        Map<LocalDate, Long> byDay = all.stream()
                .filter(s -> !localDate(s, zone).isBefore(firstDay) && !localDate(s, zone).isAfter(today))
                .collect(Collectors.groupingBy(s -> localDate(s, zone), Collectors.summingLong(s -> elapsed(s, now))));
        List<TimeSessionDailyPoint> points = new ArrayList<>();
        for (LocalDate day = firstDay; !day.isAfter(today); day = day.plusDays(1)) {
            points.add(new TimeSessionDailyPoint(day, byDay.getOrDefault(day, 0L)));
        }
        return points;
    }

    public static ZoneId resolveZone(String timeZone) {
        if (timeZone == null || timeZone.isBlank()) return ZoneOffset.UTC;
        try {
            return ZoneId.of(timeZone);
        } catch (DateTimeException e) {
            throw new BadRequestException("Invalid time zone: " + timeZone);
        }
    }

    private static LocalDate localDate(TimeSession s, ZoneId zone) {
        return s.getStartedAt().atZone(zone).toLocalDate();
    }

    private long sum(List<TimeSession> all, Instant now, Predicate<TimeSession> filter) {
        return all.stream().filter(filter).mapToLong(s -> elapsed(s, now)).sum();
    }

    private TimeSession ownedSession(UUID id, UUID userId) {
        return sessions.findByIdAndUserId(id, userId).orElseThrow(() -> new NotFoundException("Time session not found."));
    }

    private static void requireStatus(TimeSession session, TimeSessionStatus expected, String message) {
        if (session.getStatus() != expected) throw new ConflictException(message);
    }

    private static long secondsBetween(Instant start, Instant end) {
        return Math.max(0, java.time.Duration.between(start, end).getSeconds());
    }

    private static long elapsed(TimeSession s, Instant now) {
        return s.getAccumulatedSeconds() + (s.getStatus() == TimeSessionStatus.RUNNING ? secondsBetween(s.getLastResumedAt(), now) : 0);
    }

    private static TimeSessionResponse response(TimeSession s, Instant now) {
        return new TimeSessionResponse(s.getId(), s.getTaskId(), s.getStartedAt(), s.getEndedAt(), s.getPausedAt(),
                s.getAccumulatedSeconds(), elapsed(s, now), s.getStatus(), s.getCreatedAt(), s.getUpdatedAt(), now);
    }
}
