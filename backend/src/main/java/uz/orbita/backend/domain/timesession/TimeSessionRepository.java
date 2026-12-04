package uz.orbita.backend.domain.timesession;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import uz.orbita.backend.common.UserScopedRepository;

public interface TimeSessionRepository extends UserScopedRepository<TimeSession> {
    Optional<TimeSession> findFirstByUserIdAndStatusIn(UUID userId, List<TimeSessionStatus> statuses);

    List<TimeSession> findAllByUserIdOrderByStartedAtDesc(UUID userId);

    List<TimeSession> findAllByUserIdAndTaskIdOrderByStartedAtDesc(UUID userId, UUID taskId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<TimeSession> findByIdAndUserId(UUID id, UUID userId);
}
