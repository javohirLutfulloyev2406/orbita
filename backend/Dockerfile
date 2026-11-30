# --- Build stage ---
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app

COPY pom.xml .
RUN mvn -q -B dependency:go-offline

COPY src ./src
# Runs unit + @WebMvcTest tests (Surefire's default pattern never matches *IT,
# so the Testcontainers-backed integration tests are NOT run here — they need
# a Docker socket this build stage doesn't have. See pom.xml / DEPLOY.md.
RUN mvn -q -B package

# --- Runtime stage ---
FROM eclipse-temurin:21-jre-alpine AS runtime
WORKDIR /app

RUN addgroup -S orbita && adduser -S orbita -G orbita
COPY --from=build /app/target/orbita-backend.jar app.jar
RUN chown orbita:orbita app.jar
USER orbita

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/actuator/health | grep -q '"status":"UP"' || exit 1

ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75.0", "-jar", "app.jar"]
