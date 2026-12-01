package uz.orbita.backend.domain.auth;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.security.web.csrf.CsrfTokenRepository;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import uz.orbita.backend.domain.user.User;
import uz.orbita.backend.security.OrbitaUserDetails;

/**
 * Email + password registration and login, alongside (not instead of) the
 * Google OIDC flow in SecurityConfig/GoogleOidcUserService. Deliberately a
 * separate controller/file from AuthController so the existing Google-only
 * endpoint (GET /api/auth/me) is never touched by this change.
 *
 * There is no Spring Security filter for this (unlike oauth2Login, which has
 * its own filter chain) — these are plain @RequestBody endpoints that, on
 * success, build the same OrbitaUserDetails principal a Google login would
 * and manually install it into the session, following Spring Security's
 * documented "Store Authentication Manually" pattern.
 */
@RestController
@RequestMapping("/api/auth")
public class EmailAuthController {

    private final EmailPasswordAuthService service;
    private final SecurityContextRepository securityContextRepository;
    private final CsrfTokenRepository csrfTokenRepository;

    public EmailAuthController(EmailPasswordAuthService service, SecurityContextRepository securityContextRepository,
            CsrfTokenRepository csrfTokenRepository) {
        this.service = service;
        this.securityContextRepository = securityContextRepository;
        this.csrfTokenRepository = csrfTokenRepository;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public CurrentUserResponse register(@RequestBody @Valid RegisterRequest request,
            HttpServletRequest httpRequest, HttpServletResponse httpResponse) {
        User user = service.register(request);
        establishSession(user, httpRequest, httpResponse);
        return CurrentUserResponse.from(user);
    }

    @PostMapping("/login")
    public CurrentUserResponse login(@RequestBody @Valid LoginRequest request,
            HttpServletRequest httpRequest, HttpServletResponse httpResponse) {
        User user = service.login(request);
        establishSession(user, httpRequest, httpResponse);
        return CurrentUserResponse.from(user);
    }

    private void establishSession(User user, HttpServletRequest request, HttpServletResponse response) {
        OrbitaUserDetails principal = new OrbitaUserDetails(user);
        Authentication authentication = new UsernamePasswordAuthenticationToken(principal, null, principal.getAuthorities());
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);
        securityContextRepository.saveContext(context, request, response);

        // /register and /login are CSRF-ignored (SecurityConfig), so CsrfFilter
        // never runs its own deferred token generation for them — a CsrfToken
        // method parameter here would silently do nothing. Generating and
        // saving one explicitly is what actually leaves the browser with a
        // valid XSRF-TOKEN cookie for the very next (CSRF-protected) request.
        CsrfToken token = csrfTokenRepository.generateToken(request);
        csrfTokenRepository.saveToken(token, request, response);
    }
}
