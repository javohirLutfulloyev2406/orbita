-- Adds email + password as a second, independent sign-in method alongside
-- Google OIDC (see EmailPasswordAuthService). An account now has at least
-- one of google_sub / password_hash, never neither; a Google-only account
-- still has password_hash = NULL, and a password-only account still has
-- google_sub = NULL. email was previously just indexed, not unique, since
-- Google sign-in only ever looked up by sub — it must be unique now because
-- password login looks a row up by email alone.
ALTER TABLE users ALTER COLUMN google_sub DROP NOT NULL;
ALTER TABLE users ADD COLUMN password_hash VARCHAR(255);

ALTER TABLE users ADD CONSTRAINT users_has_credential
    CHECK (google_sub IS NOT NULL OR password_hash IS NOT NULL);

DROP INDEX idx_users_email;
ALTER TABLE users ADD CONSTRAINT users_email_key UNIQUE (email);
