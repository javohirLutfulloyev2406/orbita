package uz.orbita.backend.domain.journal;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import uz.orbita.backend.security.OrbitaUserDetails;

@RestController
@RequestMapping("/api/journal")
public class JournalEntryController {

    private final JournalEntryService service;

    public JournalEntryController(JournalEntryService service) {
        this.service = service;
    }

    @GetMapping
    public List<JournalEntryResponse> list(@AuthenticationPrincipal OrbitaUserDetails user) {
        return service.list(user.getId()).stream().map(JournalEntryMapper::toResponse).toList();
    }

    @GetMapping("/{id}")
    public JournalEntryResponse get(@PathVariable UUID id, @AuthenticationPrincipal OrbitaUserDetails user) {
        return JournalEntryMapper.toResponse(service.get(id, user.getId()));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public JournalEntryResponse create(@RequestBody JournalEntryCreateRequest request, @AuthenticationPrincipal OrbitaUserDetails user) {
        return JournalEntryMapper.toResponse(service.create(JournalEntryMapper.toEntity(request), user.getId()));
    }

    @PostMapping("/batch")
    @ResponseStatus(HttpStatus.CREATED)
    public List<JournalEntryResponse> createMany(@RequestBody List<JournalEntryCreateRequest> requests, @AuthenticationPrincipal OrbitaUserDetails user) {
        var entities = requests.stream().map(JournalEntryMapper::toEntity).toList();
        return service.createMany(entities, user.getId()).stream().map(JournalEntryMapper::toResponse).toList();
    }

    @PatchMapping("/{id}")
    public JournalEntryResponse update(@PathVariable UUID id, @RequestBody JsonNode patch, @AuthenticationPrincipal OrbitaUserDetails user) {
        return JournalEntryMapper.toResponse(service.update(id, user.getId(), patch));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(@PathVariable UUID id, @AuthenticationPrincipal OrbitaUserDetails user) {
        service.remove(id, user.getId());
    }

    @PutMapping
    public List<JournalEntryResponse> replaceAll(@RequestBody List<JournalEntryCreateRequest> requests, @AuthenticationPrincipal OrbitaUserDetails user) {
        var entities = requests.stream().map(JournalEntryMapper::toEntity).toList();
        service.replaceAll(user.getId(), entities);
        return service.list(user.getId()).stream().map(JournalEntryMapper::toResponse).toList();
    }
}
