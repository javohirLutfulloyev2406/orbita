package uz.orbita.backend.domain.activity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;
import uz.orbita.backend.common.CategoryId;
import uz.orbita.backend.common.UserOwnedEntity;

@Entity
@Table(name = "activities")
public class Activity extends UserOwnedEntity {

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
    @Column(nullable = false)
    private LocalDate date;

    @Column
    private Integer duration;

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public CategoryId getCategory() { return category; }
    public void setCategory(CategoryId category) { this.category = category; }

    public LocalDate getDate() { return date; }
    public void setDate(LocalDate date) { this.date = date; }

    public Integer getDuration() { return duration; }
    public void setDuration(Integer duration) { this.duration = duration; }
}
