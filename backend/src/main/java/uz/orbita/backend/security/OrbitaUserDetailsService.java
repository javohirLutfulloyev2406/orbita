package uz.orbita.backend.security;

import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import uz.orbita.backend.domain.user.UserRepository;

/**
 * Wired and ready for real login in the next phase (AuthenticationManager + a
 * /api/auth/login endpoint). Not used by the phase-1 internal-key filter, which
 * resolves the demo user directly — see InternalApiKeyAuthFilter.
 */
@Service
public class OrbitaUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;

    public OrbitaUserDetailsService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    public OrbitaUserDetails loadUserByUsername(String email) {
        return userRepository.findByEmail(email)
                .map(OrbitaUserDetails::new)
                .orElseThrow(() -> new UsernameNotFoundException("No user with that email."));
    }
}
