package uz.orbita.backend.domain.habitlog;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;
import uz.orbita.backend.common.UserOwnedEntity;

@Entity
@Table(name = "habit_logs")
public class HabitLog extends UserOwnedEntity {

    @NotNull
    @Column(name = "habit_id", nullable = false)
    private UUID habitId;

    @NotNull
    @Column(nullable = false)
    private LocalDate date;

    @Column(nullable = false)
    private boolean completed = true;

    @Column(name = "completed_at")
    private Instant completedAt;

    public UUID getHabitId() { return habitId; }
    public void setHabitId(UUID habitId) { this.habitId = habitId; }

    public LocalDate getDate() { return date; }
    public void setDate(LocalDate date) { this.date = date; }

    public boolean isCompleted() { return completed; }
    public void setCompleted(boolean completed) { this.completed = completed; }

    public Instant getCompletedAt() { return completedAt; }
    public void setCompletedAt(Instant completedAt) { this.completedAt = completedAt; }
}
