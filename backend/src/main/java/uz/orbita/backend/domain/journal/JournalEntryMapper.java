package uz.orbita.backend.domain.journal;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

public final class JournalEntryMapper {

    private JournalEntryMapper() {}

    public static JournalEntry toEntity(JournalEntryCreateRequest r) {
        JournalEntry j = new JournalEntry();
        j.setId(r.id() != null ? r.id() : UUID.randomUUID());
        j.setCreatedAt(r.createdAt());
        j.setUpdatedAt(r.updatedAt() != null ? r.updatedAt() : r.createdAt());
        j.setTitle(r.title() != null ? r.title().trim() : null);
        j.setContent(r.content() != null ? r.content() : "");
        j.setType(r.type());
        j.setDate(r.date());
        j.setTags(r.tags() != null ? new ArrayList<>(r.tags()) : new ArrayList<>());
        j.setCategory(r.category());
        j.setImage(r.image());
        return j;
    }

    public static JournalEntryResponse toResponse(JournalEntry j) {
        return new JournalEntryResponse(
                j.getId(), j.getCreatedAt(), j.getUpdatedAt(), j.getTitle(), j.getContent(), j.getType(),
                j.getDate(), List.copyOf(j.getTags()), j.getCategory(), j.getImage()
        );
    }
}
