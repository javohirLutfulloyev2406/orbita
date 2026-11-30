package uz.orbita.backend.domain.habit;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.validation.Validator;
import org.springframework.stereotype.Service;
import uz.orbita.backend.common.AbstractCrudService;

@Service
public class HabitService extends AbstractCrudService<Habit> {

    public HabitService(HabitRepository repository, ObjectMapper objectMapper, Validator validator) {
        super(repository, objectMapper, validator);
    }
}
