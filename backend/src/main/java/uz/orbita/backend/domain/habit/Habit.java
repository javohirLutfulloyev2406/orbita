package uz.orbita.backend.domain.habit;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import uz.orbita.backend.common.CategoryId;
import uz.orbita.backend.common.UserOwnedEntity;

@Entity
@Table(name = "habits")
public class Habit extends UserOwnedEntity {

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
    private HabitFrequency frequency;

    @Min(1)
    @Max(7)
    @Column(name = "target_per_week", nullable = false)
    private int targetPerWeek;

    @NotBlank
    @Column(nullable = false, length = 16)
    private String icon;

    @Column(name = "is_active", nullable = false)
    private boolean isActive = true;

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public CategoryId getCategory() { return category; }
    public void setCategory(CategoryId category) { this.category = category; }

    public HabitFrequency getFrequency() { return frequency; }
    public void setFrequency(HabitFrequency frequency) { this.frequency = frequency; }

    public int getTargetPerWeek() { return targetPerWeek; }
    public void setTargetPerWeek(int targetPerWeek) { this.targetPerWeek = targetPerWeek; }

    public String getIcon() { return icon; }
    public void setIcon(String icon) { this.icon = icon; }

    @JsonProperty("isActive")
    public boolean isActive() { return isActive; }
    public void setActive(boolean active) { isActive = active; }
}
