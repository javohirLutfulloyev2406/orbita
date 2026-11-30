package uz.orbita.backend.domain.journal;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import uz.orbita.backend.common.CategoryId;
import uz.orbita.backend.common.TimestampedUserOwnedEntity;

@Entity
@Table(name = "journal_entries")
public class JournalEntry extends TimestampedUserOwnedEntity {

    @NotBlank
    @Column(nullable = false, length = 500)
    private String title;

    @NotNull
    @Column(nullable = false)
    private String content = "";

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private JournalType type;

    @NotNull
    @Column(nullable = false)
    private LocalDate date;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "journal_entry_tags", joinColumns = @JoinColumn(name = "journal_entry_id"))
    @Column(name = "tag")
    private List<String> tags = new ArrayList<>();

    @NotNull
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private CategoryId category;

    /** Compressed data-URL image, life memories only. Unbounded TEXT column. */
    @Column
    private String image;

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }

    public JournalType getType() { return type; }
    public void setType(JournalType type) { this.type = type; }

    public LocalDate getDate() { return date; }
    public void setDate(LocalDate date) { this.date = date; }

    public List<String> getTags() { return tags; }
    public void setTags(List<String> tags) { this.tags = tags; }

    public CategoryId getCategory() { return category; }
    public void setCategory(CategoryId category) { this.category = category; }

    public String getImage() { return image; }
    public void setImage(String image) { this.image = image; }
}
