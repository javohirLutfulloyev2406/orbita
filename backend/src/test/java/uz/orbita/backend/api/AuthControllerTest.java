package uz.orbita.backend.api;

import static org.hamcrest.Matchers.is;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.oidcLogin;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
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
    void meIsUnauthorizedWithoutASession() throws Exception {
        mockMvc.perform(get("/api/auth/me")).andExpect(status().isUnauthorized());
    }

    @Test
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
    void logoutWithoutACsrfTokenIsRejected() throws Exception {
        mockMvc.perform(post("/api/auth/logout").with(oidcLogin().oidcUser(testPrincipal())))
                .andExpect(status().isForbidden());
    }

    @Test
    void logoutWithAValidCsrfTokenSucceeds() throws Exception {
        mockMvc.perform(post("/api/auth/logout").with(oidcLogin().oidcUser(testPrincipal())).with(csrf()))
                .andExpect(status().isNoContent());
    }

    @Test
    void anExpiredOrUnrecognizedSessionGrantsNoAccess() throws Exception {
        // A real expiry means the server purges the session's stored data —
        // from the server's point of view, that's indistinguishable from a
        // session id that never had a SecurityContext in it. Simulating with
        // a blank session reproduces exactly that server-side state.
        mockMvc.perform(get("/api/auth/me").session(new MockHttpSession()))
                .andExpect(status().isUnauthorized());
    }
}
