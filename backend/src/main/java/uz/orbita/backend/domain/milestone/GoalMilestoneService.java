package uz.orbita.backend.domain.milestone;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.validation.Validator;
import org.springframework.stereotype.Service;
import uz.orbita.backend.common.AbstractCrudService;

@Service
public class GoalMilestoneService extends AbstractCrudService<GoalMilestone> {

    public GoalMilestoneService(GoalMilestoneRepository repository, ObjectMapper objectMapper, Validator validator) {
        super(repository, objectMapper, validator);
    }
}
