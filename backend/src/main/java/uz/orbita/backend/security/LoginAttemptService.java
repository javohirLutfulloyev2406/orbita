package uz.orbita.backend.security;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Service;
import uz.orbita.backend.common.TooManyAttemptsException;

/**
 * In-memory brute-force guard for POST /api/auth/login, keyed by the
 * attempted email. Single-instance only (no shared store) — correct for
 * this app's single-container deployment; would need a shared backing store
 * (e.g. Redis) behind a load balancer with multiple backend instances.
 */
@Service
public class LoginAttemptService {

    private static final int MAX_ATTEMPTS = 5;
    private static final Duration LOCKOUT = Duration.ofMinutes(15);

    private record Attempts(int count, Instant lockedUntil) {
    }

    private final Map<String, Attempts> attemptsByEmail = new ConcurrentHashMap<>();

    public void checkNotLocked(String email) {
        Attempts attempts = attemptsByEmail.get(normalize(email));
        if (attempts != null && attempts.lockedUntil() != null && Instant.now().isBefore(attempts.lockedUntil())) {
            throw new TooManyAttemptsException("Too many failed login attempts. Please try again later.");
        }
    }

    public void onFailure(String email) {
        attemptsByEmail.compute(normalize(email), (key, existing) -> {
            int count = (existing == null ? 0 : existing.count()) + 1;
            Instant lockedUntil = count >= MAX_ATTEMPTS ? Instant.now().plus(LOCKOUT) : null;
            return new Attempts(count, lockedUntil);
        });
    }

    public void onSuccess(String email) {
        attemptsByEmail.remove(normalize(email));
    }

    private String normalize(String email) {
        return email.trim().toLowerCase();
    }
}
