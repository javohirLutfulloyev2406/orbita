package uz.orbita.backend.unit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import jakarta.validation.ConstraintViolationException;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import uz.orbita.backend.common.CategoryId;
import uz.orbita.backend.common.NotFoundException;
import uz.orbita.backend.common.Priority;
import uz.orbita.backend.domain.task.Task;
import uz.orbita.backend.domain.task.TaskRepository;
import uz.orbita.backend.domain.task.TaskService;
import uz.orbita.backend.domain.task.TaskStatus;
import uz.orbita.backend.domain.task.TimeBlock;

/** Exercises the generic AbstractCrudService through its TaskService subclass. */
@ExtendWith(MockitoExtension.class)
class AbstractCrudServiceTest {

    @Mock TaskRepository repository;
    TaskService service;
    UUID userId;

    @BeforeEach
    void setUp() {
        ObjectMapper objectMapper = new ObjectMapper().registerModule(new JavaTimeModule());
        Validator validator = Validation.buildDefaultValidatorFactory().getValidator();
        service = new TaskService(repository, objectMapper, validator);
        userId = UUID.randomUUID();
        lenient().when(repository.save(any())).thenAnswer(inv -> inv.getArgument(0));
    }

    private Task validTask() {
        Task t = new Task();
        t.setId(UUID.randomUUID());
        t.setTitle("Write tests");
        t.setDescription("");
        t.setCategory(CategoryId.work);
        t.setPriority(Priority.MEDIUM);
        t.setStatus(TaskStatus.PENDING);
        t.setTimeBlock(TimeBlock.ANYTIME);
        return t;
    }

    @Test
    void createAssignsOwnerAndDefaultsCreatedAt() {
        Task created = service.create(validTask(), userId);
        assertThat(created.getUserId()).isEqualTo(userId);
        assertThat(created.getCreatedAt()).isNotNull();
    }

    @Test
    void createRejectsAnEntityMissingRequiredFields() {
        Task invalid = new Task(); // no title, category, etc.
        assertThatThrownBy(() -> service.create(invalid, userId)).isInstanceOf(ConstraintViolationException.class);
    }

    @Test
    void getThrowsNotFoundWhenTheRowBelongsToSomeoneElse() {
        when(repository.findByIdAndUserId(any(), any())).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.get(UUID.randomUUID(), userId)).isInstanceOf(NotFoundException.class);
    }

    @Test
    void updateOnlyTouchesFieldsPresentInThePatch() throws Exception {
        Task existing = validTask();
        existing.setUserId(userId);
        existing.setCreatedAt(Instant.now());
        when(repository.findByIdAndUserId(existing.getId(), userId)).thenReturn(Optional.of(existing));

        ObjectMapper om = new ObjectMapper().registerModule(new JavaTimeModule());
        var patch = om.readTree("{\"title\": \"New title\"}");

        Task updated = service.update(existing.getId(), userId, patch);

        assertThat(updated.getTitle()).isEqualTo("New title");
        assertThat(updated.getCategory()).isEqualTo(CategoryId.work); // untouched
        assertThat(updated.getStatus()).isEqualTo(TaskStatus.PENDING); // untouched
    }

    @Test
    void patchCannotOverwriteIdOrUserIdEvenIfPresentInTheBody() throws Exception {
        Task existing = validTask();
        existing.setUserId(userId);
        existing.setCreatedAt(Instant.now());
        UUID originalId = existing.getId();
        when(repository.findByIdAndUserId(originalId, userId)).thenReturn(Optional.of(existing));

        ObjectMapper om = new ObjectMapper().registerModule(new JavaTimeModule());
        var patch = om.readTree("{\"id\": \"" + UUID.randomUUID() + "\", \"userId\": \"" + UUID.randomUUID() + "\"}");

        Task updated = service.update(originalId, userId, patch);

        assertThat(updated.getId()).isEqualTo(originalId);
        assertThat(updated.getUserId()).isEqualTo(userId);
    }

    @Test
    void removeDeletesOnlyAfterConfirmingOwnership() {
        Task existing = validTask();
        existing.setUserId(userId);
        when(repository.findByIdAndUserId(existing.getId(), userId)).thenReturn(Optional.of(existing));

        service.remove(existing.getId(), userId);

        verify(repository).delete(existing);
    }

    @Test
    void replaceAllWipesThenReinsertsForThisUserOnly() {
        when(repository.findAllByUserId(userId)).thenReturn(List.of(validTask()));
        List<Task> incoming = List.of(validTask(), validTask());

        service.replaceAll(userId, incoming);

        verify(repository).deleteAll(any());
        verify(repository).saveAll(incoming);
    }
}
