package uz.orbita.backend.api;

import static org.hamcrest.Matchers.is;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import jakarta.servlet.http.HttpSession;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import uz.orbita.backend.common.ConflictException;
import uz.orbita.backend.config.SecurityConfig;
import uz.orbita.backend.domain.auth.AuthController;
import uz.orbita.backend.domain.auth.EmailAuthController;
import uz.orbita.backend.domain.auth.EmailPasswordAuthService;
import uz.orbita.backend.domain.user.User;
import uz.orbita.backend.domain.user.UserRepository;
import uz.orbita.backend.security.GoogleOidcUserService;

/** AuthController is loaded alongside EmailAuthController so a session
 * established by register()/login() can be proven to work against /me too —
 * i.e. the "same authenticated user representation" requirement, tested
 * end-to-end rather than just by type. */
@WebMvcTest({EmailAuthController.class, AuthController.class})
@Import({SecurityConfig.class, GoogleOidcUserService.class})
@ActiveProfiles("test")
class EmailAuthControllerTest {

    @Autowired MockMvc mockMvc;
    @MockBean EmailPasswordAuthService service;
    @MockBean UserRepository userRepository; // transitive dependency of GoogleOidcUserService, unused here

    private User user(String email) {
        User u = new User();
        u.setId(UUID.randomUUID());
        u.setCreatedAt(Instant.now());
        u.setEmail(email);
        u.setPasswordHash("$2a$10$irrelevantIrrelevantIrrelevantIrrelevan");
        u.setLastLoginAt(Instant.now());
        return u;
    }

    @Test
    void registrationSucceedsAndTheResultingSessionWorksForOtherEndpoints() throws Exception {
        User created = user("new@example.com");
        when(service.register(any())).thenReturn(created);

        var result = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"new@example.com\",\"password\":\"correct-horse\",\"confirmPassword\":\"correct-horse\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.email", is("new@example.com")))
                .andReturn();

        HttpSession session = result.getRequest().getSession(false);

        mockMvc.perform(get("/api/auth/me").session((MockHttpSession) session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id", is(created.getId().toString())));
    }

    @Test
    void registrationLeavesTheCallerWithAValidCsrfCookieForTheNextRequest() throws Exception {
        // /register is itself CSRF-exempt (see registrationDoesNotRequireACsrfToken),
        // but the caller's very next mutating request (e.g. logout) is not — it
        // needs a real XSRF-TOKEN cookie to have been issued by this response.
        when(service.register(any())).thenReturn(user("new@example.com"));

        mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"new@example.com\",\"password\":\"correct-horse\",\"confirmPassword\":\"correct-horse\"}"))
                .andExpect(status().isCreated())
                .andExpect(cookie().exists("XSRF-TOKEN"));
    }

    @Test
    void loginLeavesTheCallerWithAValidCsrfCookieForTheNextRequest() throws Exception {
        when(service.login(any())).thenReturn(user("person@example.com"));

        mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"person@example.com\",\"password\":\"correct-horse\"}"))
                .andExpect(status().isOk())
                .andExpect(cookie().exists("XSRF-TOKEN"));
    }

    @Test
    void registrationDoesNotRequireACsrfToken() throws Exception {
        when(service.register(any())).thenReturn(user("new@example.com"));

        // Deliberately no .with(csrf()) — would 403 if CSRF were still enforced
        // here, same as it is on every authenticated mutation (see AuthControllerTest).
        mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"new@example.com\",\"password\":\"correct-horse\",\"confirmPassword\":\"correct-horse\"}"))
                .andExpect(status().isCreated());
    }

    @Test
    void registrationRejectsAMalformedEmail() throws Exception {
        mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"not-an-email\",\"password\":\"correct-horse\",\"confirmPassword\":\"correct-horse\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void registrationRejectsAWeakPassword() throws Exception {
        mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"new@example.com\",\"password\":\"short\",\"confirmPassword\":\"short\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void registrationSurfacesADuplicateEmailAs409() throws Exception {
        when(service.register(any())).thenThrow(new ConflictException("An account with this email already exists."));

        mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"taken@example.com\",\"password\":\"correct-horse\",\"confirmPassword\":\"correct-horse\"}"))
                .andExpect(status().isConflict());
    }

    @Test
    void loginSucceedsAndEstablishesASession() throws Exception {
        User existing = user("person@example.com");
        when(service.login(any())).thenReturn(existing);

        mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"person@example.com\",\"password\":\"correct-horse\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email", is("person@example.com")));
    }

    @Test
    void loginRejectsIncorrectCredentialsWith401() throws Exception {
        when(service.login(any())).thenThrow(new BadCredentialsException("Invalid email or password."));

        mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"person@example.com\",\"password\":\"wrong\"}"))
                .andExpect(status().isUnauthorized());
    }
}
