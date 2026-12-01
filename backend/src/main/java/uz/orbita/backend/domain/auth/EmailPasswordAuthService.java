package uz.orbita.backend.domain.auth;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import uz.orbita.backend.common.BadRequestException;
import uz.orbita.backend.common.ConflictException;
import uz.orbita.backend.domain.user.User;
import uz.orbita.backend.domain.user.UserRepository;
import uz.orbita.backend.security.LoginAttemptService;

/**
 * Email + password sign-in, alongside (never instead of) Google OIDC — see
 * GoogleOidcUserService. Deliberately does not auto-link to a same-email
 * Google account: registering with an email that already belongs to any
 * account (password or Google-only) is rejected outright, never merged.
 */
@Service
public class EmailPasswordAuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final LoginAttemptService loginAttemptService;
    /** A real BCrypt hash nothing will ever match, so a failed login still pays
     * the full hashing cost — response timing shouldn't reveal whether the
     * email exists, has no password, or the password was simply wrong. */
    private final String dummyHash;

    public EmailPasswordAuthService(UserRepository userRepository, PasswordEncoder passwordEncoder,
            LoginAttemptService loginAttemptService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.loginAttemptService = loginAttemptService;
        this.dummyHash = passwordEncoder.encode("orbita-timing-safety-dummy");
    }

    @Transactional
    public User register(RegisterRequest request) {
        String email = normalize(request.email());
        if (!request.password().equals(request.confirmPassword())) {
            throw new BadRequestException("Passwords do not match.");
        }
        if (userRepository.findByEmail(email).isPresent()) {
            throw new ConflictException("An account with this email already exists.");
        }

        User user = new User();
        user.setId(UUID.randomUUID());
        user.setCreatedAt(Instant.now());
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setLastLoginAt(Instant.now());
        return userRepository.save(user);
    }

    @Transactional
    public User login(LoginRequest request) {
        String email = normalize(request.email());
        loginAttemptService.checkNotLocked(email);

        Optional<User> found = userRepository.findByEmail(email);
        String hashToCheck = found.map(User::getPasswordHash).orElse(dummyHash);
        boolean passwordMatches = hashToCheck != null && passwordEncoder.matches(request.password(), hashToCheck);

        if (found.isEmpty() || found.get().getPasswordHash() == null || !passwordMatches) {
            loginAttemptService.onFailure(email);
            // Never distinguish "no such account" / "Google-only account" /
            // "wrong password" in the response — all three look identical to
            // the client, to avoid leaking which emails have accounts.
            throw new BadCredentialsException("Invalid email or password.");
        }

        loginAttemptService.onSuccess(email);
        User user = found.get();
        user.setLastLoginAt(Instant.now());
        return userRepository.save(user);
    }

    private String normalize(String email) {
        return email.trim().toLowerCase();
    }
}
