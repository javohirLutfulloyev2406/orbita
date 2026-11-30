package uz.orbita.backend.domain.habitlog;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.validation.Validator;
import org.springframework.stereotype.Service;
import uz.orbita.backend.common.AbstractCrudService;

@Service
public class HabitLogService extends AbstractCrudService<HabitLog> {

    public HabitLogService(HabitLogRepository repository, ObjectMapper objectMapper, Validator validator) {
        super(repository, objectMapper, validator);
    }
}
