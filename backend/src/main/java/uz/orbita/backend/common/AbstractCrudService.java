package uz.orbita.backend.common;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.ConstraintViolationException;
import jakarta.validation.Validator;
import java.io.IOException;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.transaction.annotation.Transactional;

/**
 * Mirrors the frontend's LocalRepository&lt;T&gt; contract (src/services/storage.ts) one-to-one,
 * so each domain module only needs a repository + DTOs + a thin controller on top of this.
 */
public abstract class AbstractCrudService<T extends UserOwnedEntity> {

    protected final UserScopedRepository<T> repository;
    private final ObjectMapper objectMapper;
    private final Validator validator;

    protected AbstractCrudService(UserScopedRepository<T> repository, ObjectMapper objectMapper, Validator validator) {
        this.repository = repository;
        this.objectMapper = objectMapper;
        this.validator = validator;
    }

    @Transactional(readOnly = true)
    public List<T> list(UUID userId) {
        return repository.findAllByUserId(userId);
    }

    /** Never expose repository.findById() directly — every read must be scoped to the caller. */
    @Transactional(readOnly = true)
    public T get(UUID id, UUID userId) {
        return repository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new NotFoundException(entityName() + " not found."));
    }

    @Transactional
    public T create(T entity, UUID userId) {
        entity.setUserId(userId);
        if (entity.getCreatedAt() == null) entity.setCreatedAt(Instant.now());
        validate(entity);
        return repository.save(entity);
    }

    @Transactional
    public List<T> createMany(List<T> entities, UUID userId) {
        Instant now = Instant.now();
        for (T e : entities) {
            e.setUserId(userId);
            if (e.getCreatedAt() == null) e.setCreatedAt(now);
            validate(e);
        }
        return repository.saveAll(entities);
    }

    /** Partial update: only JSON fields present in `patch` are touched, matching the frontend's Partial&lt;T&gt; semantics. */
    @Transactional
    public T update(UUID id, UUID userId, JsonNode patch) {
        T entity = get(id, userId);
        try {
            objectMapper.readerForUpdating(entity).readValue(patch);
        } catch (IOException e) {
            throw new BadRequestException("Could not apply the given changes: " + e.getMessage());
        }
        validate(entity);
        return repository.save(entity);
    }

    @Transactional
    public void remove(UUID id, UUID userId) {
        repository.delete(get(id, userId));
    }

    /** Replace every row this user owns in this resource with the given list — single table, single transaction. */
    @Transactional
    public void replaceAll(UUID userId, List<T> items) {
        repository.deleteAll(repository.findAllByUserId(userId));
        repository.flush();
        createMany(items, userId);
    }

    protected void validate(T entity) {
        Set<ConstraintViolation<T>> violations = validator.validate(entity);
        if (!violations.isEmpty()) throw new ConstraintViolationException(violations);
    }

    protected String entityName() {
        String name = getClass().getSimpleName();
        return name.endsWith("Service") ? name.substring(0, name.length() - "Service".length()) : name;
    }
}
