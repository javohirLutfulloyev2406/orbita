package uz.orbita.backend.common;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.Column;
import jakarta.persistence.MappedSuperclass;
import java.util.UUID;

/** A bare user_id column — not a JPA @ManyToOne — since every query here filters by it directly. */
@MappedSuperclass
public abstract class UserOwnedEntity extends BaseEntity {

    @Column(name = "user_id", nullable = false, updatable = false)
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    private UUID userId;

    public UUID getUserId() {
        return userId;
    }

    public void setUserId(UUID userId) {
        this.userId = userId;
    }
}
