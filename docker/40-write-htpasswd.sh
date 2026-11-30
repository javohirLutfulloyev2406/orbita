#!/bin/sh
# Runs as part of the official nginx image's /docker-entrypoint.d/ hooks,
# before nginx starts. Writes the Basic Auth credentials file from env vars —
# never baked into the image, never logged.
set -eu

if [ -z "${ORBITA_BASIC_AUTH_USER:-}" ] || [ -z "${ORBITA_BASIC_AUTH_HASH:-}" ]; then
    echo "40-write-htpasswd.sh: ORBITA_BASIC_AUTH_USER / ORBITA_BASIC_AUTH_HASH must be set — see DEPLOY.md" >&2
    exit 1
fi

printf '%s:%s\n' "$ORBITA_BASIC_AUTH_USER" "$ORBITA_BASIC_AUTH_HASH" > /etc/nginx/.htpasswd
# 644, not 600: nginx worker processes run as the unprivileged "nginx" user,
# not root (which is who this entrypoint script runs as) — they need read
# access. The hash is bcrypt/APR1, not a plaintext secret, so this is fine.
chmod 644 /etc/nginx/.htpasswd
