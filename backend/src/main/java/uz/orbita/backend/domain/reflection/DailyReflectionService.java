package uz.orbita.backend.domain.reflection;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.validation.Validator;
import org.springframework.stereotype.Service;
import uz.orbita.backend.common.AbstractCrudService;

@Service
public class DailyReflectionService extends AbstractCrudService<DailyReflection> {

    public DailyReflectionService(DailyReflectionRepository repository, ObjectMapper objectMapper, Validator validator) {
        super(repository, objectMapper, validator);
    }
}
