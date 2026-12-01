package uz.orbita.backend.unit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import uz.orbita.backend.common.BadRequestException;
import uz.orbita.backend.common.ConflictException;
import uz.orbita.backend.common.TooManyAttemptsException;
import uz.orbita.backend.domain.auth.EmailPasswordAuthService;
import uz.orbita.backend.domain.auth.LoginRequest;
import uz.orbita.backend.domain.auth.RegisterRequest;
import uz.orbita.backend.domain.user.User;
import uz.orbita.backend.domain.user.UserRepository;
import uz.orbita.backend.security.LoginAttemptService;

@ExtendWith(MockitoExtension.class)
class EmailPasswordAuthServiceTest {

    @Mock UserRepository userRepository;
    EmailPasswordAuthService service;

    @BeforeEach
    void setUp() {
        lenient().when(userRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        service = new EmailPasswordAuthService(userRepository, new BCryptPasswordEncoder(), new LoginAttemptService());
    }

    @Test
    void registrationHashesThePasswordAndNeverStoresItInPlainText() {
        when(userRepository.findByEmail("new@example.com")).thenReturn(Optional.empty());

        User created = service.register(new RegisterRequest("new@example.com", "correct-horse", "correct-horse"));

        assertThat(created.getPasswordHash()).isNotNull().isNotEqualTo("correct-horse").startsWith("$2a$");
        assertThat(created.getEmail()).isEqualTo("new@example.com");
        assertThat(created.getId()).isNotNull();
        assertThat(created.getGoogleSub()).isNull();
    }

    @Test
    void registrationNormalizesEmailCase() {
        when(userRepository.findByEmail("mixed@example.com")).thenReturn(Optional.empty());

        User created = service.register(new RegisterRequest("Mixed@Example.com", "correct-horse", "correct-horse"));

        assertThat(created.getEmail()).isEqualTo("mixed@example.com");
    }

    @Test
    void rejectsDuplicateEmailRegistration() {
        when(userRepository.findByEmail("taken@example.com")).thenReturn(Optional.of(new User()));

        assertThatThrownBy(() -> service.register(new RegisterRequest("taken@example.com", "correct-horse", "correct-horse")))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    void rejectsMismatchedPasswordConfirmation() {
        assertThatThrownBy(() -> service.register(new RegisterRequest("new@example.com", "correct-horse", "different-horse")))
                .isInstanceOf(BadRequestException.class);
        verifyNoInteractions(userRepository); // fails fast, before even checking for a duplicate
    }

    @Test
    void successfulLoginReturnsTheUserAndUpdatesLastLogin() {
        User existing = passwordUser("person@example.com", "correct-horse");
        when(userRepository.findByEmail("person@example.com")).thenReturn(Optional.of(existing));

        User logged = service.login(new LoginRequest("person@example.com", "correct-horse"));

        assertThat(logged.getId()).isEqualTo(existing.getId());
        verify(userRepository).save(existing);
    }

    @Test
    void rejectsIncorrectPassword() {
        User existing = passwordUser("person@example.com", "correct-horse");
        when(userRepository.findByEmail("person@example.com")).thenReturn(Optional.of(existing));

        assertThatThrownBy(() -> service.login(new LoginRequest("person@example.com", "wrong-horse")))
                .isInstanceOf(BadCredentialsException.class);
    }

    @Test
    void rejectsUnknownEmail() {
        when(userRepository.findByEmail("nobody@example.com")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.login(new LoginRequest("nobody@example.com", "whatever1")))
                .isInstanceOf(BadCredentialsException.class);
    }

    @Test
    void rejectsLoginForAGoogleOnlyAccountEvenWithoutAPassword() {
        User googleOnly = new User();
        googleOnly.setId(UUID.randomUUID());
        googleOnly.setCreatedAt(Instant.now());
        googleOnly.setEmail("google-user@example.com");
        googleOnly.setGoogleSub("sub-1");
        when(userRepository.findByEmail("google-user@example.com")).thenReturn(Optional.of(googleOnly));

        assertThatThrownBy(() -> service.login(new LoginRequest("google-user@example.com", "whatever1")))
                .isInstanceOf(BadCredentialsException.class);
    }

    @Test
    void locksOutAfterRepeatedFailedAttempts() {
        User existing = passwordUser("locked@example.com", "correct-horse");
        when(userRepository.findByEmail("locked@example.com")).thenReturn(Optional.of(existing));

        for (int i = 0; i < 5; i++) {
            assertThatThrownBy(() -> service.login(new LoginRequest("locked@example.com", "wrong")))
                    .isInstanceOf(BadCredentialsException.class);
        }

        assertThatThrownBy(() -> service.login(new LoginRequest("locked@example.com", "correct-horse")))
                .isInstanceOf(TooManyAttemptsException.class);
    }

    private User passwordUser(String email, String rawPassword) {
        User user = new User();
        user.setId(UUID.randomUUID());
        user.setCreatedAt(Instant.now());
        user.setEmail(email);
        user.setPasswordHash(new BCryptPasswordEncoder().encode(rawPassword));
        return user;
    }
}
