package uz.orbita.backend.security;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import uz.orbita.backend.config.DemoUserProperties;
import uz.orbita.backend.domain.user.User;
import uz.orbita.backend.domain.user.UserRepository;

/**
 * Seeds exactly one user at startup, from environment variables — never from a
 * Flyway migration, so no password (even a demo one) is ever baked into SQL
 * checked into source control.
 */
@Component
public class DemoUserInitializer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoUserInitializer.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final DemoUserProperties demoUserProperties;

    public DemoUserInitializer(UserRepository userRepository, PasswordEncoder passwordEncoder,
                                DemoUserProperties demoUserProperties) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.demoUserProperties = demoUserProperties;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (demoUserProperties.getEmail() == null || demoUserProperties.getPassword() == null) {
            throw new IllegalStateException(
                    "ORBITA_DEMO_EMAIL / ORBITA_DEMO_PASSWORD must be set — see DEPLOY.md.");
        }
        if (userRepository.findByEmail(demoUserProperties.getEmail()).isPresent()) {
            return;
        }
        User user = new User();
        user.setId(java.util.UUID.randomUUID());
        user.setCreatedAt(java.time.Instant.now());
        user.setEmail(demoUserProperties.getEmail());
        user.setPasswordHash(passwordEncoder.encode(demoUserProperties.getPassword()));
        user.setDisplayName(demoUserProperties.getDisplayName());
        userRepository.save(user);
        log.info("Seeded demo user {}", demoUserProperties.getEmail());
    }
}
