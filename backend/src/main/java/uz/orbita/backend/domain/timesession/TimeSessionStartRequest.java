package uz.orbita.backend.domain.timesession;

import java.time.Instant;
import java.util.UUID;

public record TimeSessionStartRequest(UUID taskId) {}
