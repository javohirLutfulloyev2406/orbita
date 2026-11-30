# --- Build stage ---
FROM node:20-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# --- Runtime stage ---
FROM nginx:1.27-alpine AS runtime

RUN rm -rf /usr/share/nginx/html/* \
    && rm -f /etc/nginx/conf.d/default.conf

# Templated at container start (envsubst, built into the base image's
# entrypoint) so ORBITA_INTERNAL_API_KEY never has to be baked into the image.
COPY nginx.conf /etc/nginx/templates/default.conf.template
COPY docker/40-write-htpasswd.sh /docker-entrypoint.d/40-write-htpasswd.sh
RUN chmod +x /docker-entrypoint.d/40-write-htpasswd.sh
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1/ >/dev/null 2>&1 || exit 1

CMD ["nginx", "-g", "daemon off;"]
