package uz.orbita.backend.domain.planitem;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.validation.Validator;
import org.springframework.stereotype.Service;
import uz.orbita.backend.common.AbstractCrudService;

@Service
public class PlanItemService extends AbstractCrudService<PlanItem> {

    public PlanItemService(PlanItemRepository repository, ObjectMapper objectMapper, Validator validator) {
        super(repository, objectMapper, validator);
    }
}
