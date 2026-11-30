package uz.orbita.backend.domain.journal;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.validation.Validator;
import org.springframework.stereotype.Service;
import uz.orbita.backend.common.AbstractCrudService;

@Service
public class JournalEntryService extends AbstractCrudService<JournalEntry> {

    public JournalEntryService(JournalEntryRepository repository, ObjectMapper objectMapper, Validator validator) {
        super(repository, objectMapper, validator);
    }
}
