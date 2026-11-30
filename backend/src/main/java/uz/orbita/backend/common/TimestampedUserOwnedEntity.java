package uz.orbita.backend.common;

import jakarta.persistence.Column;
import jakarta.persistence.MappedSuperclass;
import jakarta.persistence.PreUpdate;
import java.time.Instant;

/** For the 4 entities that track updatedAt (Task, Goal, JournalEntry, DailyReflection). */
@MappedSuperclass
public abstract class TimestampedUserOwnedEntity extends UserOwnedEntity {

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }

    @PreUpdate
    void touch() {
        this.updatedAt = Instant.now();
    }
}
