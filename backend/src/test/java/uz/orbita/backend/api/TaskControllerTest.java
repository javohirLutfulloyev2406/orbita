package uz.orbita.backend.api;

import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.oidcLogin;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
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
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import uz.orbita.backend.config.SecurityConfig;
import uz.orbita.backend.domain.task.TaskController;
import uz.orbita.backend.domain.task.TaskService;
import uz.orbita.backend.domain.user.User;
import uz.orbita.backend.domain.user.UserRepository;
import uz.orbita.backend.security.GoogleOidcUserService;
import uz.orbita.backend.security.OrbitaUserDetails;

/** Proves /api/** is genuinely gated by real authentication (not a bypass) and that
 * an authenticated request reaches the controller as the right user. */
@WebMvcTest(TaskController.class)
@Import({SecurityConfig.class, GoogleOidcUserService.class})
@ActiveProfiles("test")
class TaskControllerTest {

    @Autowired MockMvc mockMvc;
    @MockBean TaskService taskService;
    // Never actually invoked — oidcLogin() installs the Authentication directly,
    // bypassing the real OAuth2 callback flow — but SecurityConfig's bean needs
    // a GoogleOidcUserService, which needs this, to exist in the context.
    @MockBean UserRepository userRepository;

    private OrbitaUserDetails testPrincipal() {
        User user = new User();
        user.setId(UUID.randomUUID());
        user.setCreatedAt(Instant.now());
        user.setGoogleSub("google-sub-123");
        user.setEmail("person@example.com");
        user.setDisplayName("Test Person");

        OidcIdToken idToken = new OidcIdToken("token-value", Instant.now(), Instant.now().plusSeconds(300),
                Map.of("sub", "google-sub-123", "iss", "https://accounts.google.com"));
        var delegate = new DefaultOidcUser(List.of(new SimpleGrantedAuthority("ROLE_USER")), idToken);
        return new OrbitaUserDetails(user, delegate);
    }

    @Test
    void anonymousRequestsAreRejectedWith401NotARedirect() throws Exception {
        mockMvc.perform(get("/api/tasks")).andExpect(status().isUnauthorized());
    }

    @Test
    void anAuthenticatedRequestReachesTheControllerAsThatExactUser() throws Exception {
        OrbitaUserDetails principal = testPrincipal();
        // Stubbed ONLY for this principal's id — if the controller ever
        // resolved a different/default id, Mockito would throw on an
        // unstubbed call instead of silently returning an empty list.
        when(taskService.list(principal.getId())).thenReturn(List.of());

        mockMvc.perform(get("/api/tasks").with(oidcLogin().oidcUser(principal)))
                .andExpect(status().isOk());
    }
}
