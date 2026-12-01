-- Identity is the verified Google subject (sub), never email — see
-- GoogleOidcUserService. Email/name/picture are profile data refreshed on
-- every login, not identifiers.
CREATE TABLE users (
    id             UUID PRIMARY KEY,
    google_sub     VARCHAR(255) NOT NULL UNIQUE,
    email          VARCHAR(255) NOT NULL,
    display_name   VARCHAR(255),
    picture_url    TEXT,
    created_at     TIMESTAMPTZ NOT NULL,
    last_login_at  TIMESTAMPTZ
);
CREATE INDEX idx_users_email ON users(email);
