package uz.orbita.backend.domain.user;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import java.time.Instant;
import uz.orbita.backend.common.BaseEntity;

/**
 * An account has at least one of two independent credentials: the verified
 * Google subject (googleSub, see GoogleOidcUserService) or a BCrypt password
 * hash (see EmailPasswordAuthService) — never neither, enforced by a DB
 * CHECK constraint (V8 migration). Email is never the Google identity (sub
 * is), but it IS the password-login identity, so it's globally unique.
 * Email/displayName/pictureUrl are profile data, refreshed on every Google
 * login; a password-only account sets email once at registration.
 */
@Entity
@Table(name = "users")
public class User extends BaseEntity {

    @Column(name = "google_sub", updatable = false, unique = true)
    private String googleSub;

    @Email
    @NotBlank
    @Column(nullable = false, unique = true)
    private String email;

    /** BCrypt hash, never the raw password. Null for a Google-only account. */
    @JsonIgnore
    @Column(name = "password_hash")
    private String passwordHash;

    @Column(name = "display_name")
    private String displayName;

    @Column(name = "picture_url")
    private String pictureUrl;

    @Column(name = "last_login_at")
    private Instant lastLoginAt;

    public String getGoogleSub() {
        return googleSub;
    }

    public void setGoogleSub(String googleSub) {
        this.googleSub = googleSub;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public void setPasswordHash(String passwordHash) {
        this.passwordHash = passwordHash;
    }

    public String getDisplayName() {
        return displayName;
    }

    public void setDisplayName(String displayName) {
        this.displayName = displayName;
    }

    public String getPictureUrl() {
        return pictureUrl;
    }

    public void setPictureUrl(String pictureUrl) {
        this.pictureUrl = pictureUrl;
    }

    public Instant getLastLoginAt() {
        return lastLoginAt;
    }

    public void setLastLoginAt(Instant lastLoginAt) {
        this.lastLoginAt = lastLoginAt;
    }
}
