package uz.orbita.backend.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.concurrent.atomic.AtomicReference;
import org.springframework.lang.NonNull;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;
import uz.orbita.backend.config.DemoUserProperties;
import uz.orbita.backend.config.SecurityProperties;

/**
 * Phase-1 service-to-service gate: only Nginx (the frontend container) knows this
 * key, and it is never sent to the browser. It maps every request that presents
 * it to the single seeded demo user. The public-facing gate is Nginx's own HTTP
 * Basic Auth in front of /api/ — see nginx.conf and DEPLOY.md. This filter is
 * removed, not extended, once real per-user login replaces it.
 */
public class InternalApiKeyAuthFilter extends OncePerRequestFilter {

    public static final String HEADER = "X-Internal-Api-Key";

    private final SecurityProperties securityProperties;
    private final DemoUserProperties demoUserProperties;
    private final OrbitaUserDetailsService userDetailsService;
    private final AtomicReference<OrbitaUserDetails> cachedDemoUser = new AtomicReference<>();

    public InternalApiKeyAuthFilter(SecurityProperties securityProperties, DemoUserProperties demoUserProperties,
                                     OrbitaUserDetailsService userDetailsService) {
        this.securityProperties = securityProperties;
        this.demoUserProperties = demoUserProperties;
        this.userDetailsService = userDetailsService;
    }

    @Override
    protected void doFilterInternal(@NonNull HttpServletRequest request, @NonNull HttpServletResponse response,
                                     @NonNull FilterChain chain) throws ServletException, IOException {
        String presented = request.getHeader(HEADER);
        if (presented != null && constantTimeEquals(presented, securityProperties.getInternalApiKey())) {
            OrbitaUserDetails demoUser = resolveDemoUser();
            var auth = new UsernamePasswordAuthenticationToken(demoUser, null, demoUser.getAuthorities());
            SecurityContextHolder.getContext().setAuthentication(auth);
        }
        chain.doFilter(request, response);
    }

    private OrbitaUserDetails resolveDemoUser() {
        OrbitaUserDetails cached = cachedDemoUser.get();
        if (cached != null) return cached;
        OrbitaUserDetails loaded = userDetailsService.loadUserByUsername(demoUserProperties.getEmail());
        cachedDemoUser.set(loaded);
        return loaded;
    }

    private static boolean constantTimeEquals(String a, String b) {
        if (a == null || b == null) return false;
        return MessageDigest.isEqual(a.getBytes(StandardCharsets.UTF_8), b.getBytes(StandardCharsets.UTF_8));
    }
}
