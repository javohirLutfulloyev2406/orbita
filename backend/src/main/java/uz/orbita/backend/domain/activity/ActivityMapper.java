package uz.orbita.backend.domain.activity;

import java.util.UUID;

public final class ActivityMapper {

    private ActivityMapper() {}

    public static Activity toEntity(ActivityCreateRequest r) {
        Activity a = new Activity();
        a.setId(r.id() != null ? r.id() : UUID.randomUUID());
        a.setCreatedAt(r.createdAt());
        a.setTitle(r.title() != null ? r.title().trim() : null);
        a.setDescription(r.description() != null ? r.description() : "");
        a.setCategory(r.category());
        a.setDate(r.date());
        a.setDuration(r.duration());
        return a;
    }

    public static ActivityResponse toResponse(Activity a) {
        return new ActivityResponse(a.getId(), a.getCreatedAt(), a.getTitle(), a.getDescription(), a.getCategory(), a.getDate(), a.getDuration());
    }
}
