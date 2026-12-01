package uz.orbita.backend.domain.auth;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import uz.orbita.backend.security.OrbitaUserDetails;

/**
 * Logout itself has no handler method here — it's wired directly into
 * SecurityConfig's .logout(...) (POST /api/auth/logout), since Spring
 * Security's LogoutFilter already does exactly what's needed (invalidate
 * session, clear the cookie) without any custom business logic.
 */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    @GetMapping("/me")
    public CurrentUserResponse me(@AuthenticationPrincipal OrbitaUserDetails principal, CsrfToken csrfToken) {
        // Resolving CsrfToken as a parameter forces Spring Security's deferred
        // token to actually be generated and saved (i.e. the XSRF-TOKEN cookie
        // written) — without this, a pure-GET bootstrap call like this one
        // would never cause the cookie to be set, leaving the frontend with
        // nothing to echo back on its first POST/PATCH/DELETE. This endpoint
        // runs on every app load, so it's the natural place for that nudge.
        return CurrentUserResponse.from(principal.getUser());
    }
}
