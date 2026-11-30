package uz.orbita.backend.domain.habit;

import java.util.UUID;

public final class HabitMapper {

    private HabitMapper() {}

    public static Habit toEntity(HabitCreateRequest r) {
        Habit h = new Habit();
        h.setId(r.id() != null ? r.id() : UUID.randomUUID());
        h.setCreatedAt(r.createdAt());
        h.setTitle(r.title() != null ? r.title().trim() : null);
        h.setDescription(r.description() != null ? r.description() : "");
        h.setCategory(r.category());
        h.setFrequency(r.frequency());
        h.setTargetPerWeek(r.targetPerWeek() != null ? r.targetPerWeek() : 7);
        h.setIcon(r.icon());
        h.setActive(r.isActive() == null || r.isActive());
        return h;
    }

    public static HabitResponse toResponse(Habit h) {
        return new HabitResponse(
                h.getId(), h.getCreatedAt(), h.getTitle(), h.getDescription(), h.getCategory(),
                h.getFrequency(), h.getTargetPerWeek(), h.getIcon(), h.isActive()
        );
    }
}
