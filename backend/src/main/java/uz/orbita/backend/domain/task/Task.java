package uz.orbita.backend.domain.task;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;
import uz.orbita.backend.common.CategoryId;
import uz.orbita.backend.common.Priority;
import uz.orbita.backend.common.TimestampedUserOwnedEntity;

@Entity
@Table(name = "tasks")
public class Task extends TimestampedUserOwnedEntity {

    @NotBlank
    @Column(nullable = false, length = 500)
    private String title;

    @NotNull
    @Column(nullable = false)
    private String description = "";

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private CategoryId category;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private Priority priority;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private TaskStatus status;

    @Column(name = "due_date")
    private LocalDate dueDate;

    @Column(name = "estimated_duration")
    private Integer estimatedDuration;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(name = "time_block", nullable = false, length = 10)
    private TimeBlock timeBlock;

    @Column(name = "is_main_focus", nullable = false)
    private boolean isMainFocus;

    @Column(name = "goal_id")
    private UUID goalId;

    @Column(name = "week_start")
    private LocalDate weekStart;

    @Column(name = "completed_at")
    private Instant completedAt;

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public CategoryId getCategory() { return category; }
    public void setCategory(CategoryId category) { this.category = category; }

    public Priority getPriority() { return priority; }
    public void setPriority(Priority priority) { this.priority = priority; }

    public TaskStatus getStatus() { return status; }
    public void setStatus(TaskStatus status) { this.status = status; }

    public LocalDate getDueDate() { return dueDate; }
    public void setDueDate(LocalDate dueDate) { this.dueDate = dueDate; }

    public Integer getEstimatedDuration() { return estimatedDuration; }
    public void setEstimatedDuration(Integer estimatedDuration) { this.estimatedDuration = estimatedDuration; }

    public TimeBlock getTimeBlock() { return timeBlock; }
    public void setTimeBlock(TimeBlock timeBlock) { this.timeBlock = timeBlock; }

    @JsonProperty("isMainFocus")
    public boolean isMainFocus() { return isMainFocus; }
    public void setMainFocus(boolean mainFocus) { isMainFocus = mainFocus; }

    public UUID getGoalId() { return goalId; }
    public void setGoalId(UUID goalId) { this.goalId = goalId; }

    public LocalDate getWeekStart() { return weekStart; }
    public void setWeekStart(LocalDate weekStart) { this.weekStart = weekStart; }

    public Instant getCompletedAt() { return completedAt; }
    public void setCompletedAt(Instant completedAt) { this.completedAt = completedAt; }
}
