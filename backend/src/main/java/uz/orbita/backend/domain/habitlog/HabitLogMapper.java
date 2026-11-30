package uz.orbita.backend.domain.habitlog;

import java.util.UUID;

public final class HabitLogMapper {

    private HabitLogMapper() {}

    public static HabitLog toEntity(HabitLogCreateRequest r) {
        HabitLog l = new HabitLog();
        l.setId(r.id() != null ? r.id() : UUID.randomUUID());
        l.setCreatedAt(r.createdAt());
        l.setHabitId(r.habitId());
        l.setDate(r.date());
        l.setCompleted(r.completed() == null || r.completed());
        l.setCompletedAt(r.completedAt());
        return l;
    }

    public static HabitLogResponse toResponse(HabitLog l) {
        return new HabitLogResponse(l.getId(), l.getCreatedAt(), l.getHabitId(), l.getDate(), l.isCompleted(), l.getCompletedAt());
    }
}
