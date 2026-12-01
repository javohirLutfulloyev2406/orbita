package uz.orbita.backend.security;

import java.time.Instant;
import java.util.UUID;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserRequest;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserService;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import uz.orbita.backend.domain.user.User;
import uz.orbita.backend.domain.user.UserRepository;

/**
 * Resolves the ORBITA account for a Google sign-in. The verified Google
 * "sub" claim — never the email — is the identity key: Google guarantees sub
 * is stable and unique per account, while email can change or (for other
 * providers) be unverified. First-time sign-in creates a new, empty account;
 * no demo data is ever attached here (see dataService in the frontend —
 * that's a separate, explicit, user-triggered action).
 */
@Service
public class GoogleOidcUserService extends OidcUserService {

    private final UserRepository userRepository;

    public GoogleOidcUserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    @Transactional
    public OidcUser loadUser(OidcUserRequest userRequest) {
        OidcUser oidcUser = super.loadUser(userRequest);
        User user = resolveUser(oidcUser);
        return new OrbitaUserDetails(user, oidcUser);
    }

    /** Separated from loadUser() so it's unit-testable without a real network
     * call to Google's userinfo endpoint (which super.loadUser() makes). */
    public User resolveUser(OidcUser oidcUser) {
        String sub = oidcUser.getSubject();
        if (sub == null || sub.isBlank()) {
            throw new OAuth2AuthenticationException(new OAuth2Error("invalid_sub"), "Google did not provide a subject claim.");
        }
        String email = oidcUser.getEmail();
        if (email == null || email.isBlank()) {
            throw new OAuth2AuthenticationException(new OAuth2Error("missing_email"), "Google account has no email.");
        }
        if (Boolean.FALSE.equals(oidcUser.getClaims().get("email_verified"))) {
            throw new OAuth2AuthenticationException(new OAuth2Error("unverified_email"), "Google account email is not verified.");
        }

        User user = userRepository.findByGoogleSub(sub).orElseGet(() -> {
            // Never auto-link to an existing account just because the email
            // matches — that account may have been created with a password
            // this Google sign-in knows nothing about. Fail clearly instead
            // of silently merging, and before the unique-email constraint
            // would otherwise turn this into an opaque 500/409.
            userRepository.findByEmail(email).ifPresent(existing -> {
                throw new OAuth2AuthenticationException(new OAuth2Error("email_already_registered"),
                        "An account with this email already exists. Sign in with email and password instead.");
            });
            User u = new User();
            u.setId(UUID.randomUUID());
            u.setCreatedAt(Instant.now());
            u.setGoogleSub(sub);
            return u;
        });
        // Refresh profile fields every login — Google is the source of truth for these.
        user.setEmail(email);
        user.setDisplayName(oidcUser.getFullName());
        user.setPictureUrl(oidcUser.getPicture());
        user.setLastLoginAt(Instant.now());
        userRepository.save(user);
        return user;
    }
}
