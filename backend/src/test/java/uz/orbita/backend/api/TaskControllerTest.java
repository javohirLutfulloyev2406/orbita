package uz.orbita.backend.api;

import static org.hamcrest.Matchers.is;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.times;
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
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import uz.orbita.backend.common.CategoryId;
import uz.orbita.backend.common.Priority;
import uz.orbita.backend.config.SecurityConfig;
import uz.orbita.backend.domain.task.Task;
import uz.orbita.backend.domain.task.TaskController;
import uz.orbita.backend.domain.task.TaskService;
import uz.orbita.backend.domain.task.TaskStatus;
import uz.orbita.backend.domain.task.TimeBlock;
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

    private static Task stubTask(UUID id) {
        Task t = new Task();
        t.setId(id);
        t.setCreatedAt(Instant.now());
        t.setUpdatedAt(Instant.now());
        t.setTitle("Write the report");
        t.setDescription("");
        t.setCategory(CategoryId.work);
        t.setPriority(Priority.MEDIUM);
        t.setStatus(TaskStatus.PENDING);
        t.setTimeBlock(TimeBlock.MORNING);
        return t;
    }

    private static final String VALID_TASK_BODY = """
            {"title":"Write the report","category":"work","priority":"MEDIUM","timeBlock":"MORNING"}
            """;

    @Test
    void creatingATaskWithAValidCsrfTokenSucceedsAndPersistsExactlyOnce() throws Exception {
        OrbitaUserDetails principal = testPrincipal();
        when(taskService.create(any(Task.class), eq(principal.getId()))).thenReturn(stubTask(UUID.randomUUID()));

        mockMvc.perform(post("/api/tasks").with(oidcLogin().oidcUser(principal)).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(VALID_TASK_BODY))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.title", is("Write the report")));

        verify(taskService, times(1)).create(any(Task.class), eq(principal.getId()));
    }

    @Test
    void creatingATaskWithoutACsrfTokenIsRejectedWith403AndNeverReachesTheService() throws Exception {
        // This is the exact 403 the user's bug report screenshot showed:
        // CsrfFilter rejects the request before it reaches TaskController at
        // all, so nothing is persisted — confirmed here via zero interactions
        // with the (mocked) service layer, not just an HTTP status code.
        OrbitaUserDetails principal = testPrincipal();

        mockMvc.perform(post("/api/tasks").with(oidcLogin().oidcUser(principal))
                        .contentType(MediaType.APPLICATION_JSON).content(VALID_TASK_BODY))
                .andExpect(status().isForbidden());

        verifyNoInteractions(taskService);
    }

    @Test
    void retryingAfterAFailureCreatesASecondIndependentTaskBecauseTheServerHasNoIdempotencyKey() throws Exception {
        // Documents the actual backend contract the frontend's duplicate-
        // prevention fix depends on: POST /api/tasks has no dedup of its own,
        // so if a client blindly retries a full "create" after a partial
        // failure, it WILL get a second, independent Task row. Preventing
        // that is therefore necessarily a client-side responsibility — see
        // TaskForm.tsx / QuickAdd.tsx's createdTaskId tracking.
        OrbitaUserDetails principal = testPrincipal();
        when(taskService.create(any(Task.class), eq(principal.getId())))
                .thenReturn(stubTask(UUID.randomUUID()), stubTask(UUID.randomUUID()));

        mockMvc.perform(post("/api/tasks").with(oidcLogin().oidcUser(principal)).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(VALID_TASK_BODY))
                .andExpect(status().isCreated());
        mockMvc.perform(post("/api/tasks").with(oidcLogin().oidcUser(principal)).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(VALID_TASK_BODY))
                .andExpect(status().isCreated());

        verify(taskService, times(2)).create(any(Task.class), eq(principal.getId()));
    }
}
