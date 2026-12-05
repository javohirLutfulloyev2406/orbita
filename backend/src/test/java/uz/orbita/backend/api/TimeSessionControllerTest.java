package uz.orbita.backend.api;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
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
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;
import uz.orbita.backend.config.SecurityConfig;
import uz.orbita.backend.domain.timesession.TimeSessionController;
import uz.orbita.backend.domain.timesession.TimeSessionService;
import uz.orbita.backend.domain.user.User;
import uz.orbita.backend.domain.user.UserRepository;
import uz.orbita.backend.security.GoogleOidcUserService;
import uz.orbita.backend.security.OrbitaUserDetails;

@WebMvcTest(TimeSessionController.class)
@Import({SecurityConfig.class, GoogleOidcUserService.class})
@ActiveProfiles("test")
class TimeSessionControllerTest {
    @Autowired MockMvc mockMvc;
    @MockBean TimeSessionService service;
    @MockBean UserRepository userRepository;

    private OrbitaUserDetails principal() {
        User user = new User(); user.setId(UUID.randomUUID()); user.setCreatedAt(Instant.now());
        user.setGoogleSub("google-sub"); user.setEmail("person@example.com"); user.setDisplayName("Test");
        OidcIdToken token = new OidcIdToken("token", Instant.now(), Instant.now().plusSeconds(300),
                Map.of("sub", "google-sub", "iss", "https://accounts.google.com"));
        return new OrbitaUserDetails(user, new DefaultOidcUser(List.of(new SimpleGrantedAuthority("ROLE_USER")), token));
    }

    @Test void anonymousRequestsAreRejected() throws Exception {
        mockMvc.perform(get("/api/time-sessions/active")).andExpect(status().isUnauthorized());
    }

    @Test void startUsesAuthenticatedUserIdAndRequiresCsrf() throws Exception {
        OrbitaUserDetails user = principal();
        when(service.start(any(UUID.class), eq(user.getId()))).thenReturn(null);
        mockMvc.perform(post("/api/time-sessions/start").with(oidcLogin().oidcUser(user)).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"taskId\":\"" + UUID.randomUUID() + "\"}"))
                .andExpect(status().isCreated());
        verify(service).start(any(UUID.class), eq(user.getId()));
    }

    @Test void startWithoutCsrfNeverReachesService() throws Exception {
        OrbitaUserDetails user = principal();
        mockMvc.perform(post("/api/time-sessions/start").with(oidcLogin().oidcUser(user))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"taskId\":\"" + UUID.randomUUID() + "\"}"))
                .andExpect(status().isForbidden());
        verifyNoInteractions(service);
    }

    @Test void activeTimerCanBeNull() throws Exception {
        OrbitaUserDetails user = principal();
        when(service.active(user.getId())).thenReturn(null);
        mockMvc.perform(get("/api/time-sessions/active").with(oidcLogin().oidcUser(user)))
                .andExpect(status().isOk()).andExpect(jsonPath("$").doesNotExist());
    }
}
