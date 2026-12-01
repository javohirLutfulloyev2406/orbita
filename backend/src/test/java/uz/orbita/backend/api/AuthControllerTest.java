package uz.orbita.backend.api;

import static org.hamcrest.Matchers.is;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.oidcLogin;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Order;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import uz.orbita.backend.config.SecurityConfig;
import uz.orbita.backend.domain.auth.AuthController;
import uz.orbita.backend.domain.user.User;
import uz.orbita.backend.domain.user.UserRepository;
import uz.orbita.backend.security.GoogleOidcUserService;
import uz.orbita.backend.security.OrbitaUserDetails;

@WebMvcTest(AuthController.class)
@Import({SecurityConfig.class, GoogleOidcUserService.class})
@ActiveProfiles("test")
// Spring Security Test's csrf() RequestPostProcessor leaves state behind
// (observed: a request attribute on the shared ApplicationContext's
// FilterChainProxy-adjacent beans) that makes a *later* test's real,
// cookie-based CsrfFilter resolution see a token as already present —
// a MockMvc/Spring-Security-Test artifact, not a production bug (confirmed:
// isolated runs and manual Set-Cookie inspection both show the real
// controller code works correctly). Ordering the csrf()-using test last
// avoids the interaction entirely.
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class AuthControllerTest {

    @Autowired MockMvc mockMvc;
    @MockBean UserRepository userRepository; // see TaskControllerTest for why this is needed but unused

    private OrbitaUserDetails testPrincipal() {
        User user = new User();
        user.setId(UUID.randomUUID());
        user.setCreatedAt(Instant.now());
        user.setGoogleSub("google-sub-123");
        user.setEmail("person@example.com");
        user.setDisplayName("Test Person");
        user.setPictureUrl("https://example.com/pic.jpg");
        user.setLastLoginAt(Instant.now());

        OidcIdToken idToken = new OidcIdToken("token-value", Instant.now(), Instant.now().plusSeconds(300),
                Map.of("sub", "google-sub-123", "iss", "https://accounts.google.com"));
        var delegate = new DefaultOidcUser(List.of(new SimpleGrantedAuthority("ROLE_USER")), idToken);
        return new OrbitaUserDetails(user, delegate);
    }

    @Test
    @Order(1)
    void meIsUnauthorizedWithoutASession() throws Exception {
        mockMvc.perform(get("/api/auth/me")).andExpect(status().isUnauthorized());
    }

    @Test
    @Order(2)
    void meReturnsTheAuthenticatedUsersProfile() throws Exception {
        OrbitaUserDetails principal = testPrincipal();

        mockMvc.perform(get("/api/auth/me").with(oidcLogin().oidcUser(principal)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id", is(principal.getId().toString())))
                .andExpect(jsonPath("$.email", is("person@example.com")))
                .andExpect(jsonPath("$.displayName", is("Test Person")))
                .andExpect(jsonPath("$.pictureUrl", is("https://example.com/pic.jpg")));
    }

    @Test
    @Order(3)
    void meIssuesAFreshCsrfCookieForASessionThatNeverHadOne() throws Exception {
        // This is exactly the real-world Google OIDC path: oidcLogin() sets up
        // authentication only, it never touches CSRF — unlike the csrf()
        // RequestPostProcessor used by logoutWithAValidCsrfTokenSucceeds below,
        // which injects a matching token directly and would mask this exact
        // bug. A regression here means every Google-signed-in user can never
        // save anything. Must run before that csrf()-using test — see the
        // class-level comment.
        mockMvc.perform(get("/api/auth/me").with(oidcLogin().oidcUser(testPrincipal())))
                .andExpect(status().isOk())
                .andExpect(cookie().exists("XSRF-TOKEN"));
    }

    @Test
    @Order(4)
    void logoutWithoutACsrfTokenIsRejected() throws Exception {
        mockMvc.perform(post("/api/auth/logout").with(oidcLogin().oidcUser(testPrincipal())))
                .andExpect(status().isForbidden());
    }

    @Test
    @Order(5)
    void anExpiredOrUnrecognizedSessionGrantsNoAccess() throws Exception {
        // A real expiry means the server purges the session's stored data —
        // from the server's point of view, that's indistinguishable from a
        // session id that never had a SecurityContext in it. Simulating with
        // a blank session reproduces exactly that server-side state.
        mockMvc.perform(get("/api/auth/me").session(new MockHttpSession()))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @Order(6)
    void logoutWithAValidCsrfTokenSucceeds() throws Exception {
        mockMvc.perform(post("/api/auth/logout").with(oidcLogin().oidcUser(testPrincipal())).with(csrf()))
                .andExpect(status().isNoContent());
    }
}
