package uz.orbita.backend.domain.goal;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.validation.Validator;
import org.springframework.stereotype.Service;
import uz.orbita.backend.common.AbstractCrudService;

@Service
public class GoalService extends AbstractCrudService<Goal> {

    public GoalService(GoalRepository repository, ObjectMapper objectMapper, Validator validator) {
        super(repository, objectMapper, validator);
    }
}
