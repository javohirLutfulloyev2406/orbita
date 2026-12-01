package uz.orbita.backend.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import org.springframework.security.web.util.matcher.AntPathRequestMatcher;
import uz.orbita.backend.security.GoogleOidcUserService;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    /** BCrypt for email+password accounts — Google accounts never have a password. */
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    /** Shared by the filter chain below and EmailAuthController's manual
     * "store authentication after register/login" step, so both read/write
     * the session the same way. */
    @Bean
    public SecurityContextRepository securityContextRepository() {
        return new HttpSessionSecurityContextRepository();
    }

    /** Named so EmailAuthController can inject the exact same repository the
     * filter chain uses below — needed because /register and /login are
     * CSRF-ignored (see below), which makes CsrfFilter skip its own deferred
     * token generation for them entirely; resolving a CsrfToken method
     * parameter there is a no-op. Manually generating+saving a token through
     * this repository after a successful register/login is what actually
     * leaves the caller with a valid XSRF-TOKEN cookie for its next request. */
    @Bean
    public CsrfTokenRepository csrfTokenRepository() {
        return CookieCsrfTokenRepository.withHttpOnlyFalse();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http, GoogleOidcUserService googleOidcUserService,
            SecurityContextRepository securityContextRepository, CsrfTokenRepository csrfTokenRepository) throws Exception {
        AntPathRequestMatcher apiMatcher = new AntPathRequestMatcher("/api/**");
        AuthenticationEntryPoint apiEntryPoint = new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED);

        http
                // Session-cookie auth is same-origin-only (frontend + /api + /oauth2 all
                // sit behind the same Nginx origin — see nginx.conf) so CSRF matters here,
                // unlike phase 1's stateless internal-key bridge. Cookie-based token repo
                // is the standard pattern for an SPA: JS reads the XSRF-TOKEN cookie and
                // echoes it back as a header on every mutating request (see storage.ts).
                .csrf(csrf -> csrf
                        .csrfTokenRepository(csrfTokenRepository)
                        // Spring Security's default handler (XorCsrfTokenRequestAttributeHandler,
                        // since 5.8) expects the submitted header to be an XOR-obscured encoding
                        // of the token, not the raw value — but the cookie always holds the raw
                        // value (see CookieCsrfTokenRepository), and storage.ts reads that raw
                        // cookie and echoes it back verbatim, the standard SPA pattern. Spring's
                        // own docs call this out explicitly for cookie-reading SPAs: use the
                        // plain CsrfTokenRequestAttributeHandler instead, which compares as-is.
                        .csrfTokenRequestHandler(new CsrfTokenRequestAttributeHandler())
                        // A brand-new anonymous visitor has no session yet, so no valid CSRF
                        // cookie to echo back — same chicken-and-egg problem the Google flow
                        // avoids by being GET-only. These two endpoints are the only mutating
                        // ones reachable pre-login; every other /api/** mutation (including
                        // logout, once authenticated) stays fully CSRF-protected.
                        .ignoringRequestMatchers("/api/auth/register", "/api/auth/login"))
                .securityContext(sc -> sc.securityContextRepository(securityContextRepository))
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.IF_REQUIRED))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/actuator/health/**").permitAll()
                        .requestMatchers("/oauth2/**", "/login/**").permitAll()
                        // Must come before the blanket apiMatcher.authenticated() rule below —
                        // these two are the only /api/** endpoints reachable pre-login.
                        .requestMatchers("/api/auth/register", "/api/auth/login").permitAll()
                        .requestMatchers(apiMatcher).authenticated()
                        .anyRequest().denyAll())
                .oauth2Login(oauth2 -> oauth2
                        .userInfoEndpoint(userInfo -> userInfo.oidcUserService(googleOidcUserService))
                        // Always land back on the SPA shell; there is no meaningful "saved
                        // request" to restore since the frontend's own routes never reach
                        // this backend (Nginx serves them directly) — see nginx.conf.
                        .defaultSuccessUrl("/", true))
                .logout(logout -> logout
                        .logoutUrl("/api/auth/logout")
                        .invalidateHttpSession(true)
                        // Also clear XSRF-TOKEN, not just the session cookie — leaving a stale
                        // CSRF cookie behind after logout is harmless on its own (the next
                        // login always overwrites it with a fresh value), but clearing both
                        // together keeps "logged out" an unambiguous, fully-clean client state.
                        .deleteCookies("JSESSIONID", "XSRF-TOKEN")
                        .logoutSuccessHandler((request, response, authentication) -> response.setStatus(HttpStatus.NO_CONTENT.value())))
                .exceptionHandling(ex -> ex.defaultAuthenticationEntryPointFor(apiEntryPoint, apiMatcher));

        return http.build();
    }
}
