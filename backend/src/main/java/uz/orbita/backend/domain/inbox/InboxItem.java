package uz.orbita.backend.domain.inbox;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import uz.orbita.backend.common.UserOwnedEntity;

@Entity
@Table(name = "inbox_items")
public class InboxItem extends UserOwnedEntity {

    @NotBlank
    @Column(nullable = false, length = 500)
    private String title;

    @NotNull
    @Column(nullable = false)
    private String description = "";

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private InboxType type;

    @Column(nullable = false)
    private boolean processed;

    @Enumerated(EnumType.STRING)
    @Column(name = "processed_as", length = 10)
    private InboxTarget processedAs;

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public InboxType getType() { return type; }
    public void setType(InboxType type) { this.type = type; }

    public boolean isProcessed() { return processed; }
    public void setProcessed(boolean processed) { this.processed = processed; }

    public InboxTarget getProcessedAs() { return processedAs; }
    public void setProcessedAs(InboxTarget processedAs) { this.processedAs = processedAs; }
}
