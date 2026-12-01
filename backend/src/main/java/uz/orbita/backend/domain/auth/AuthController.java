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
        // Spring Security's CsrfToken is a LAZY wrapper (since the 5.8+ deferred
        // token change) — merely declaring the parameter does nothing; the
        // supplier (and therefore CookieCsrfTokenRepository.saveToken, i.e. the
        // XSRF-TOKEN Set-Cookie) only actually runs once something calls
        // .getToken() on it. Without this line, a Google-OIDC session (which,
        // unlike EmailAuthController, has no other code path that seeds the
        // cookie) would never get one, and every subsequent POST/PATCH/DELETE
        // would 403 forever — this endpoint runs on every app load, so it's the
        // one place that must force it.
        csrfToken.getToken();
        return CurrentUserResponse.from(principal.getUser());
    }
}
