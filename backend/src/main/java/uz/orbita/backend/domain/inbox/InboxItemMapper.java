package uz.orbita.backend.domain.inbox;

import java.util.UUID;

public final class InboxItemMapper {

    private InboxItemMapper() {}

    public static InboxItem toEntity(InboxItemCreateRequest r) {
        InboxItem i = new InboxItem();
        i.setId(r.id() != null ? r.id() : UUID.randomUUID());
        i.setCreatedAt(r.createdAt());
        i.setTitle(r.title() != null ? r.title().trim() : null);
        i.setDescription(r.description() != null ? r.description() : "");
        i.setType(r.type());
        i.setProcessed(r.processed() != null && r.processed());
        i.setProcessedAs(r.processedAs());
        return i;
    }

    public static InboxItemResponse toResponse(InboxItem i) {
        return new InboxItemResponse(i.getId(), i.getCreatedAt(), i.getTitle(), i.getDescription(), i.getType(), i.isProcessed(), i.getProcessedAs());
    }
}
