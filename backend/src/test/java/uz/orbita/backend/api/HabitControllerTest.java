package uz.orbita.backend.api;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.oidcLogin;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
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
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import uz.orbita.backend.common.ConflictException;
import uz.orbita.backend.config.SecurityConfig;
import uz.orbita.backend.domain.habit.Habit;
import uz.orbita.backend.domain.habit.HabitController;
import uz.orbita.backend.domain.habit.HabitService;
import uz.orbita.backend.domain.user.User;
import uz.orbita.backend.domain.user.UserRepository;
import uz.orbita.backend.security.GoogleOidcUserService;
import uz.orbita.backend.security.OrbitaUserDetails;

/** Mirrors TaskControllerTest's auth/CSRF assertions for the Habit domain, plus
 * the habit-creation-fails scenario the audit explicitly asked to cover. */
@WebMvcTest(HabitController.class)
@Import({SecurityConfig.class, GoogleOidcUserService.class})
@ActiveProfiles("test")
class HabitControllerTest {

    @Autowired MockMvc mockMvc;
    @MockBean HabitService habitService;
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
    void anonymousRequestsAreRejectedWith401() throws Exception {
        mockMvc.perform(get("/api/habits")).andExpect(status().isUnauthorized());
    }

    @Test
    void creatingAHabitThatFailsReturnsAnErrorAndNeverSilentlyReportsSuccess() throws Exception {
        // Simulates the DB-level failure habitService.create can genuinely
        // throw (e.g. a unique/check constraint violation mapped by
        // AbstractCrudService) — confirms the controller surfaces it as a
        // real error response rather than swallowing it. The frontend's
        // matching guarantee (no success toast reaches the user when this
        // happens) lives in DataProvider.tsx's run(), not here.
        OrbitaUserDetails principal = testPrincipal();
        when(habitService.create(any(Habit.class), eq(principal.getId())))
                .thenThrow(new ConflictException("This change conflicts with existing data."));

        mockMvc.perform(post("/api/habits").with(oidcLogin().oidcUser(principal)).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"Drink water","category":"health","frequency":"DAILY","targetPerWeek":7}
                                """))
                .andExpect(status().isConflict());
    }

    @Test
    void creatingAHabitWithoutACsrfTokenIsRejectedAndNeverReachesTheService() throws Exception {
        OrbitaUserDetails principal = testPrincipal();

        mockMvc.perform(post("/api/habits").with(oidcLogin().oidcUser(principal))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"Drink water","category":"health","frequency":"DAILY","targetPerWeek":7}
                                """))
                .andExpect(status().isForbidden());

        verifyNoInteractions(habitService);
    }
}
