package uz.orbita.backend.domain.inbox;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.validation.Validator;
import org.springframework.stereotype.Service;
import uz.orbita.backend.common.AbstractCrudService;

@Service
public class InboxItemService extends AbstractCrudService<InboxItem> {

    public InboxItemService(InboxItemRepository repository, ObjectMapper objectMapper, Validator validator) {
        super(repository, objectMapper, validator);
    }
}
