package uz.orbita.backend.domain.planitem;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;
import java.util.UUID;
import uz.orbita.backend.common.UserOwnedEntity;

@Entity
@Table(name = "plan_items")
public class PlanItem extends UserOwnedEntity {

    @NotNull
    @Column(name = "task_id", nullable = false)
    private UUID taskId;

    @NotNull
    @Column(nullable = false)
    private LocalDate date;

    @Column(name = "start_time", length = 5)
    private String startTime;

    @Column(name = "end_time", length = 5)
    private String endTime;

    /** JSON key "order" to match the frontend's PlanItem.order; column is "position" ("order" is a SQL keyword). */
    @Column(name = "position", nullable = false)
    private long order;

    @Column(name = "is_main_focus", nullable = false)
    private boolean isMainFocus;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private PlanItemState state;

    @Column(name = "moved_to")
    private LocalDate movedTo;

    @Column(name = "moved_from")
    private LocalDate movedFrom;

    public UUID getTaskId() { return taskId; }
    public void setTaskId(UUID taskId) { this.taskId = taskId; }

    public LocalDate getDate() { return date; }
    public void setDate(LocalDate date) { this.date = date; }

    public String getStartTime() { return startTime; }
    public void setStartTime(String startTime) { this.startTime = startTime; }

    public String getEndTime() { return endTime; }
    public void setEndTime(String endTime) { this.endTime = endTime; }

    @JsonProperty("order")
    public long getOrder() { return order; }
    @JsonProperty("order")
    public void setOrder(long order) { this.order = order; }

    @JsonProperty("isMainFocus")
    public boolean isMainFocus() { return isMainFocus; }
    public void setMainFocus(boolean mainFocus) { isMainFocus = mainFocus; }

    public PlanItemState getState() { return state; }
    public void setState(PlanItemState state) { this.state = state; }

    public LocalDate getMovedTo() { return movedTo; }
    public void setMovedTo(LocalDate movedTo) { this.movedTo = movedTo; }

    public LocalDate getMovedFrom() { return movedFrom; }
    public void setMovedFrom(LocalDate movedFrom) { this.movedFrom = movedFrom; }
}
