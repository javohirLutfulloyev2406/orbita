package uz.orbita.backend.it;

import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.PostgreSQLContainer;

/**
 * Shared base for Testcontainers-backed integration tests. Spring Boot's
 * autoconfigured Flyway runs real migrations against this container on
 * context startup — if the context loads at all, V1-V7 already succeeded.
 *
 * Deliberately NOT using @Testcontainers/@Container here: that JUnit5
 * extension starts/stops containers per test CLASS, but this static field is
 * inherited by several subclasses — the first subclass to finish would stop
 * the (shared) container out from under the others, leaving their cached
 * Spring ApplicationContexts pointed at a dead port. This is Testcontainers'
 * documented "singleton container" pattern instead: start it once, for the
 * whole JVM fork, and let the Ryuk reaper clean it up at the end.
 *
 * webEnvironment is MOCK, not NONE: Spring Boot's OAuth2 client
 * auto-configuration (which SecurityConfig's oauth2Login() needs a
 * ClientRegistrationRepository bean from) is conditional on a servlet web
 * application being present — NONE disables that conditional entirely and
 * the context fails to start. MOCK satisfies it without binding a real port.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.MOCK)
@ActiveProfiles("test")
public abstract class AbstractIT {

    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine")
            .withDatabaseName("orbita_test")
            .withUsername("orbita_test")
            .withPassword("orbita_test");

    static {
        POSTGRES.start();
    }

    @DynamicPropertySource
    static void datasourceProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        registry.add("spring.datasource.username", POSTGRES::getUsername);
        registry.add("spring.datasource.password", POSTGRES::getPassword);
    }
}
