package uz.orbita.backend.domain.timesession;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import uz.orbita.backend.common.TimestampedUserOwnedEntity;

@Entity
@Table(name = "time_sessions")
public class TimeSession extends TimestampedUserOwnedEntity {

    @Column(name = "task_id", nullable = false)
    private UUID taskId;

    @Column(name = "started_at", nullable = false)
    private Instant startedAt;

    @Column(name = "last_resumed_at")
    private Instant lastResumedAt;

    @Column(name = "ended_at")
    private Instant endedAt;

    @Column(name = "paused_at")
    private Instant pausedAt;

    @Column(name = "accumulated_seconds", nullable = false)
    private long accumulatedSeconds;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private TimeSessionStatus status;

    public UUID getTaskId() { return taskId; }
    public void setTaskId(UUID taskId) { this.taskId = taskId; }
    public Instant getStartedAt() { return startedAt; }
    public void setStartedAt(Instant startedAt) { this.startedAt = startedAt; }
    public Instant getLastResumedAt() { return lastResumedAt; }
    public void setLastResumedAt(Instant lastResumedAt) { this.lastResumedAt = lastResumedAt; }
    public Instant getEndedAt() { return endedAt; }
    public void setEndedAt(Instant endedAt) { this.endedAt = endedAt; }
    public Instant getPausedAt() { return pausedAt; }
    public void setPausedAt(Instant pausedAt) { this.pausedAt = pausedAt; }
    public long getAccumulatedSeconds() { return accumulatedSeconds; }
    public void setAccumulatedSeconds(long accumulatedSeconds) { this.accumulatedSeconds = accumulatedSeconds; }
    public TimeSessionStatus getStatus() { return status; }
    public void setStatus(TimeSessionStatus status) { this.status = status; }
}
