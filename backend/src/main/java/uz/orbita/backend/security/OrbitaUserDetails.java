package uz.orbita.backend.security;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;
import org.springframework.security.oauth2.core.oidc.OidcUserInfo;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import uz.orbita.backend.domain.user.User;

/**
 * The authenticated principal for every request. Wraps our own User row
 * together with, for a Google sign-in, Spring's OidcUser (the verified
 * Google identity) — so controllers resolve the ORBITA-internal id via
 * @AuthenticationPrincipal OrbitaUserDetails user; user.getId(), exactly the
 * pattern every domain controller already uses, regardless of which
 * authentication method the session came from.
 *
 * An email+password session has no real OidcUser (there was no OAuth2
 * handshake) — delegate is null there, and every OidcUser-interface method
 * falls back to a safe default instead of delegating. Nothing in this
 * codebase actually calls getClaims()/getIdToken()/getUserInfo() outside
 * Spring Security's own OAuth2-login plumbing (which only runs for a real
 * Google session, where delegate is never null), so this is safe.
 */
public class OrbitaUserDetails implements OidcUser {

    private final UUID id;
    private final User user;
    private final OidcUser delegate;

    public OrbitaUserDetails(User user, OidcUser delegate) {
        this.id = user.getId();
        this.user = user;
        this.delegate = delegate;
    }

    /** Email + password session — there is no Google OidcUser to wrap. */
    public OrbitaUserDetails(User user) {
        this(user, null);
    }

    public UUID getId() {
        return id;
    }

    public User getUser() {
        return user;
    }

    @Override
    public Map<String, Object> getClaims() {
        return delegate != null ? delegate.getClaims() : Map.of();
    }

    @Override
    public OidcUserInfo getUserInfo() {
        return delegate != null ? delegate.getUserInfo() : null;
    }

    @Override
    public OidcIdToken getIdToken() {
        return delegate != null ? delegate.getIdToken() : null;
    }

    @Override
    public Map<String, Object> getAttributes() {
        return delegate != null ? delegate.getAttributes() : Map.of();
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return delegate != null ? delegate.getAuthorities() : List.of(new SimpleGrantedAuthority("ROLE_USER"));
    }

    @Override
    public String getName() {
        return delegate != null ? delegate.getName() : id.toString();
    }
}
