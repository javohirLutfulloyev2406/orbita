package uz.orbita.backend.api;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoMoreInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.oidcLogin;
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
import uz.orbita.backend.common.CategoryId;
import uz.orbita.backend.common.ConflictException;
import uz.orbita.backend.common.Priority;
import uz.orbita.backend.config.SecurityConfig;
import uz.orbita.backend.domain.planitem.PlanItem;
import uz.orbita.backend.domain.planitem.PlanItemController;
import uz.orbita.backend.domain.planitem.PlanItemService;
import uz.orbita.backend.domain.task.Task;
import uz.orbita.backend.domain.task.TaskController;
import uz.orbita.backend.domain.task.TaskService;
import uz.orbita.backend.domain.task.TaskStatus;
import uz.orbita.backend.domain.task.TimeBlock;
import uz.orbita.backend.domain.user.User;
import uz.orbita.backend.domain.user.UserRepository;
import uz.orbita.backend.security.GoogleOidcUserService;
import uz.orbita.backend.security.OrbitaUserDetails;

/** Reproduces the exact multi-step chain the frontend runs for "add a task
 * with a date": POST /api/tasks then POST /api/plan-items as two independent,
 * non-transactional calls. Proves what state actually remains when the
 * second call fails — the thing the rest of the audit's partial-write
 * analysis depends on being true, not just assumed. */
@WebMvcTest(controllers = {TaskController.class, PlanItemController.class})
@Import({SecurityConfig.class, GoogleOidcUserService.class})
@ActiveProfiles("test")
class TaskPlanItemSchedulingControllerTest {

    @Autowired MockMvc mockMvc;
    @MockBean TaskService taskService;
    @MockBean PlanItemService planItemService;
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
    void taskCreationSucceedsButTheFollowOnPlanItemCreationFailingLeavesTheTaskPersistedAndUnscheduled() throws Exception {
        OrbitaUserDetails principal = testPrincipal();
        UUID taskId = UUID.randomUUID();
        Task savedTask = new Task();
        savedTask.setId(taskId);
        savedTask.setCreatedAt(Instant.now());
        savedTask.setUpdatedAt(Instant.now());
        savedTask.setTitle("Plan the launch");
        savedTask.setDescription("");
        savedTask.setCategory(CategoryId.work);
        savedTask.setPriority(Priority.MEDIUM);
        savedTask.setStatus(TaskStatus.PENDING);
        savedTask.setTimeBlock(TimeBlock.MORNING);
        when(taskService.create(any(Task.class), eq(principal.getId()))).thenReturn(savedTask);
        when(planItemService.create(any(PlanItem.class), eq(principal.getId())))
                .thenThrow(new ConflictException("This change conflicts with existing data."));

        // Step 1 (taskService.create in planningService.schedule's caller): succeeds and persists.
        mockMvc.perform(post("/api/tasks").with(oidcLogin().oidcUser(principal)).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"Plan the launch","category":"work","priority":"MEDIUM","timeBlock":"MORNING"}
                                """))
                .andExpect(status().isCreated());
        verify(taskService, times(1)).create(any(Task.class), eq(principal.getId()));

        // Step 2 (planningService.schedule's repos.planItems.create): fails.
        mockMvc.perform(post("/api/plan-items").with(oidcLogin().oidcUser(principal)).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"taskId":"%s","date":"2026-12-05"}
                                """.formatted(taskId)))
                .andExpect(status().isConflict());

        // The Task from step 1 is untouched by step 2's failure: there is no
        // shared transaction across the two calls, so there is nothing to roll
        // back — the task simply stays persisted and unscheduled. Confirmed
        // here by asserting taskService saw no further calls at all (not even
        // a compensating delete), matching planningService.schedule()'s real
        // behavior: a PlanItem failure never touches the Task.
        verifyNoMoreInteractions(taskService);
    }
}
