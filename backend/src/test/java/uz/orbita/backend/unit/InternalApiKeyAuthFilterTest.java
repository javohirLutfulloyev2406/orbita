package uz.orbita.backend.unit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import jakarta.servlet.FilterChain;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.core.context.SecurityContextHolder;
import uz.orbita.backend.config.DemoUserProperties;
import uz.orbita.backend.config.SecurityProperties;
import uz.orbita.backend.domain.user.User;
import uz.orbita.backend.domain.user.UserRepository;
import uz.orbita.backend.security.InternalApiKeyAuthFilter;
import uz.orbita.backend.security.OrbitaUserDetailsService;

@ExtendWith(MockitoExtension.class)
class InternalApiKeyAuthFilterTest {

    @Mock HttpServletRequest request;
    @Mock HttpServletResponse response;
    @Mock FilterChain chain;
    @Mock UserRepository userRepository;

    InternalApiKeyAuthFilter filter;

    @BeforeEach
    void setUp() {
        SecurityProperties securityProperties = new SecurityProperties();
        securityProperties.setInternalApiKey("the-real-key");
        DemoUserProperties demoUserProperties = new DemoUserProperties();
        demoUserProperties.setEmail("demo@orbita.local");
        demoUserProperties.setPassword("irrelevant");

        User demoUser = new User();
        demoUser.setId(UUID.randomUUID());
        demoUser.setCreatedAt(Instant.now());
        demoUser.setEmail("demo@orbita.local");
        demoUser.setPasswordHash("hash");
        lenient().when(userRepository.findByEmail("demo@orbita.local")).thenReturn(Optional.of(demoUser));

        filter = new InternalApiKeyAuthFilter(securityProperties, demoUserProperties,
                new OrbitaUserDetailsService(userRepository));
    }

    @AfterEach
    void clearContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void doesNotAuthenticateWhenTheHeaderIsMissing() throws Exception {
        when(request.getHeader(InternalApiKeyAuthFilter.HEADER)).thenReturn(null);

        filter.doFilter(request, response, chain);

        assertThat(SecurityContextHolder.getContext().getAuthentication()).isNull();
        verify(chain).doFilter(request, response);
    }

    @Test
    void doesNotAuthenticateWhenTheHeaderIsWrong() throws Exception {
        when(request.getHeader(InternalApiKeyAuthFilter.HEADER)).thenReturn("wrong-key");

        filter.doFilter(request, response, chain);

        assertThat(SecurityContextHolder.getContext().getAuthentication()).isNull();
    }

    @Test
    void authenticatesAsTheDemoUserWhenTheHeaderMatches() throws Exception {
        when(request.getHeader(InternalApiKeyAuthFilter.HEADER)).thenReturn("the-real-key");

        filter.doFilter(request, response, chain);

        assertThat(SecurityContextHolder.getContext().getAuthentication()).isNotNull();
        assertThat(SecurityContextHolder.getContext().getAuthentication().isAuthenticated()).isTrue();
    }
}
