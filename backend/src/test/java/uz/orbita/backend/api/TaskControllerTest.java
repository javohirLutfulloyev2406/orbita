package uz.orbita.backend.api;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import uz.orbita.backend.config.SecurityConfig;
import uz.orbita.backend.domain.task.TaskController;
import uz.orbita.backend.domain.task.TaskService;
import uz.orbita.backend.domain.user.User;
import uz.orbita.backend.domain.user.UserRepository;
import uz.orbita.backend.security.InternalApiKeyAuthFilter;
import uz.orbita.backend.security.OrbitaUserDetailsService;

/** Proves /api/** is genuinely gated (not a bypass) and that valid requests reach the controller. */
@WebMvcTest(TaskController.class)
@Import({SecurityConfig.class, OrbitaUserDetailsService.class})
@ActiveProfiles("test")
class TaskControllerTest {

    @Autowired MockMvc mockMvc;
    @MockBean TaskService taskService;
    @MockBean UserRepository userRepository;

    private void stubDemoUser() {
        User demoUser = new User();
        demoUser.setId(UUID.randomUUID());
        demoUser.setCreatedAt(Instant.now());
        demoUser.setEmail("demo@orbita.local");
        demoUser.setPasswordHash("unused");
        when(userRepository.findByEmail("demo@orbita.local")).thenReturn(Optional.of(demoUser));
    }

    @Test
    void requestsWithoutTheInternalApiKeyAreRejected() throws Exception {
        mockMvc.perform(get("/api/tasks")).andExpect(status().isUnauthorized());
    }

    @Test
    void requestsWithTheWrongInternalApiKeyAreRejected() throws Exception {
        mockMvc.perform(get("/api/tasks").header(InternalApiKeyAuthFilter.HEADER, "not-the-right-key"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void requestsWithTheCorrectInternalApiKeyReachTheController() throws Exception {
        stubDemoUser();
        when(taskService.list(any())).thenReturn(List.of());

        mockMvc.perform(get("/api/tasks").header(InternalApiKeyAuthFilter.HEADER, "test-internal-key"))
                .andExpect(status().isOk());
    }

}
