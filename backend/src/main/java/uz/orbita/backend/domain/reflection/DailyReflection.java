package uz.orbita.backend.domain.reflection;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;
import uz.orbita.backend.common.TimestampedUserOwnedEntity;

@Entity
@Table(name = "daily_reflections")
public class DailyReflection extends TimestampedUserOwnedEntity {

    @NotNull
    @Column(nullable = false)
    private LocalDate date;

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private Mood mood;

    @Min(1)
    @Max(5)
    @Column(name = "energy_level", nullable = false)
    private int energyLevel;

    @NotNull
    @Column(name = "biggest_achievement", nullable = false)
    private String biggestAchievement = "";

    @NotNull
    @Column(nullable = false)
    private String improvement = "";

    @NotNull
    @Column(name = "lesson_learned", nullable = false)
    private String lessonLearned = "";

    @NotNull
    @Column(name = "tomorrow_focus", nullable = false)
    private String tomorrowFocus = "";

    public LocalDate getDate() { return date; }
    public void setDate(LocalDate date) { this.date = date; }

    public Mood getMood() { return mood; }
    public void setMood(Mood mood) { this.mood = mood; }

    public int getEnergyLevel() { return energyLevel; }
    public void setEnergyLevel(int energyLevel) { this.energyLevel = energyLevel; }

    public String getBiggestAchievement() { return biggestAchievement; }
    public void setBiggestAchievement(String biggestAchievement) { this.biggestAchievement = biggestAchievement; }

    public String getImprovement() { return improvement; }
    public void setImprovement(String improvement) { this.improvement = improvement; }

    public String getLessonLearned() { return lessonLearned; }
    public void setLessonLearned(String lessonLearned) { this.lessonLearned = lessonLearned; }

    public String getTomorrowFocus() { return tomorrowFocus; }
    public void setTomorrowFocus(String tomorrowFocus) { this.tomorrowFocus = tomorrowFocus; }
}
