package uz.orbita.backend.unit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import uz.orbita.backend.domain.user.User;
import uz.orbita.backend.domain.user.UserRepository;
import uz.orbita.backend.security.GoogleOidcUserService;

@ExtendWith(MockitoExtension.class)
class GoogleOidcUserServiceTest {

    @Mock UserRepository userRepository;
    GoogleOidcUserService service;

    @BeforeEach
    void setUp() {
        service = new GoogleOidcUserService(userRepository);
        lenient().when(userRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        // Only the email-conflict test below overrides this — everyone else
        // is a fresh or already-sub-matched email, never a password account.
        lenient().when(userRepository.findByEmail(any())).thenReturn(Optional.empty());
    }

    private OidcUser googleUser(String sub, String email, String name, String picture) {
        OidcIdToken idToken = new OidcIdToken("token", Instant.now(), Instant.now().plusSeconds(300), Map.of(
                "sub", sub, "email", email, "name", name, "picture", picture, "iss", "https://accounts.google.com"
        ));
        return new DefaultOidcUser(List.of(new SimpleGrantedAuthority("ROLE_USER")), idToken);
    }

    @Test
    void firstSignInCreatesANewEmptyAccountKeyedBySub() {
        when(userRepository.findByGoogleSub("sub-1")).thenReturn(Optional.empty());

        User created = service.resolveUser(googleUser("sub-1", "person@example.com", "A Person", "https://img/p.jpg"));

        assertThat(created.getGoogleSub()).isEqualTo("sub-1");
        assertThat(created.getEmail()).isEqualTo("person@example.com");
        assertThat(created.getDisplayName()).isEqualTo("A Person");
        assertThat(created.getPictureUrl()).isEqualTo("https://img/p.jpg");
        assertThat(created.getLastLoginAt()).isNotNull();
        assertThat(created.getId()).isNotNull();
    }

    @Test
    void returningUserIsMatchedBySubNotEmailAndProfileFieldsAreRefreshed() {
        UUID existingId = UUID.randomUUID();
        User existing = new User();
        existing.setId(existingId);
        existing.setCreatedAt(Instant.now().minusSeconds(86_400));
        existing.setGoogleSub("sub-1");
        existing.setEmail("old@example.com");
        existing.setDisplayName("Old Name");
        when(userRepository.findByGoogleSub("sub-1")).thenReturn(Optional.of(existing));

        User resolved = service.resolveUser(googleUser("sub-1", "new@example.com", "New Name", "https://img/new.jpg"));

        assertThat(resolved.getId()).isEqualTo(existingId); // same account, not a duplicate
        assertThat(resolved.getEmail()).isEqualTo("new@example.com");
        assertThat(resolved.getDisplayName()).isEqualTo("New Name");

        ArgumentCaptor<User> saved = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(saved.capture());
        assertThat(saved.getValue().getId()).isEqualTo(existingId);
    }

    @Test
    void rejectsAnAccountWithNoEmail() {
        OidcIdToken idToken = new OidcIdToken("token", Instant.now(), Instant.now().plusSeconds(300),
                Map.of("sub", "sub-2", "iss", "https://accounts.google.com"));
        OidcUser noEmail = new DefaultOidcUser(List.of(new SimpleGrantedAuthority("ROLE_USER")), idToken);

        assertThatThrownBy(() -> service.resolveUser(noEmail)).isInstanceOf(OAuth2AuthenticationException.class);
    }

    @Test
    void rejectsAnAccountWithUnverifiedEmail() {
        OidcIdToken idToken = new OidcIdToken("token", Instant.now(), Instant.now().plusSeconds(300), Map.of(
                "sub", "sub-3", "email", "unverified@example.com", "email_verified", false, "iss", "https://accounts.google.com"
        ));
        OidcUser unverified = new DefaultOidcUser(List.of(new SimpleGrantedAuthority("ROLE_USER")), idToken);

        assertThatThrownBy(() -> service.resolveUser(unverified)).isInstanceOf(OAuth2AuthenticationException.class);
    }

    @Test
    void rejectsGoogleSignInWhenEmailAlreadyBelongsToAPasswordAccount() {
        User passwordAccount = new User();
        passwordAccount.setId(UUID.randomUUID());
        passwordAccount.setCreatedAt(Instant.now());
        passwordAccount.setEmail("shared@example.com");
        passwordAccount.setPasswordHash("$2a$10$irrelevant");
        when(userRepository.findByGoogleSub("sub-4")).thenReturn(Optional.empty());
        when(userRepository.findByEmail("shared@example.com")).thenReturn(Optional.of(passwordAccount));

        assertThatThrownBy(() -> service.resolveUser(googleUser("sub-4", "shared@example.com", "Someone", "https://img/s.jpg")))
                .isInstanceOf(OAuth2AuthenticationException.class);
    }
}
