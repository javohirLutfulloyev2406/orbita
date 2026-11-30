package uz.orbita.backend.common;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.repository.NoRepositoryBean;

@NoRepositoryBean
public interface UserScopedRepository<T extends UserOwnedEntity> extends JpaRepository<T, UUID> {
    List<T> findAllByUserId(UUID userId);

    Optional<T> findByIdAndUserId(UUID id, UUID userId);
}
