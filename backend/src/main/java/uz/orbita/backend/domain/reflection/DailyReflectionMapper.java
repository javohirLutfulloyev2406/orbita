package uz.orbita.backend.domain.reflection;

import java.util.UUID;

public final class DailyReflectionMapper {

    private DailyReflectionMapper() {}

    public static DailyReflection toEntity(DailyReflectionCreateRequest r) {
        DailyReflection d = new DailyReflection();
        d.setId(r.id() != null ? r.id() : UUID.randomUUID());
        d.setCreatedAt(r.createdAt());
        d.setUpdatedAt(r.updatedAt() != null ? r.updatedAt() : r.createdAt());
        d.setDate(r.date());
        d.setMood(r.mood());
        d.setEnergyLevel(r.energyLevel() != null ? r.energyLevel() : 3);
        d.setBiggestAchievement(r.biggestAchievement() != null ? r.biggestAchievement() : "");
        d.setImprovement(r.improvement() != null ? r.improvement() : "");
        d.setLessonLearned(r.lessonLearned() != null ? r.lessonLearned() : "");
        d.setTomorrowFocus(r.tomorrowFocus() != null ? r.tomorrowFocus() : "");
        return d;
    }

    public static DailyReflectionResponse toResponse(DailyReflection d) {
        return new DailyReflectionResponse(
                d.getId(), d.getCreatedAt(), d.getUpdatedAt(), d.getDate(), d.getMood(), d.getEnergyLevel(),
                d.getBiggestAchievement(), d.getImprovement(), d.getLessonLearned(), d.getTomorrowFocus()
        );
    }
}
