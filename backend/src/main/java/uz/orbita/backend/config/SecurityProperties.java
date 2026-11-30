package uz.orbita.backend.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.security")
public class SecurityProperties {

    /**
     * Shared secret the frontend's Nginx container attaches to every request it
     * proxies to this backend. Never sent to or known by the browser. This is a
     * transitional, phase-1 mechanism — see DEPLOY.md — replaced by real per-user
     * login/JWT once that lands; the UserDetailsService/PasswordEncoder below are
     * already wired for that.
     */
    private String internalApiKey;

    public String getInternalApiKey() {
        return internalApiKey;
    }

    public void setInternalApiKey(String internalApiKey) {
        this.internalApiKey = internalApiKey;
    }
}
