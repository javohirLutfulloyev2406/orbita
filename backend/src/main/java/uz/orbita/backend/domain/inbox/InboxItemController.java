package uz.orbita.backend.domain.inbox;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import uz.orbita.backend.security.OrbitaUserDetails;

@RestController
@RequestMapping("/api/inbox")
public class InboxItemController {

    private final InboxItemService service;

    public InboxItemController(InboxItemService service) {
        this.service = service;
    }

    @GetMapping
    public List<InboxItemResponse> list(@AuthenticationPrincipal OrbitaUserDetails user) {
        return service.list(user.getId()).stream().map(InboxItemMapper::toResponse).toList();
    }

    @GetMapping("/{id}")
    public InboxItemResponse get(@PathVariable UUID id, @AuthenticationPrincipal OrbitaUserDetails user) {
        return InboxItemMapper.toResponse(service.get(id, user.getId()));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public InboxItemResponse create(@RequestBody InboxItemCreateRequest request, @AuthenticationPrincipal OrbitaUserDetails user) {
        return InboxItemMapper.toResponse(service.create(InboxItemMapper.toEntity(request), user.getId()));
    }

    @PostMapping("/batch")
    @ResponseStatus(HttpStatus.CREATED)
    public List<InboxItemResponse> createMany(@RequestBody List<InboxItemCreateRequest> requests, @AuthenticationPrincipal OrbitaUserDetails user) {
        var entities = requests.stream().map(InboxItemMapper::toEntity).toList();
        return service.createMany(entities, user.getId()).stream().map(InboxItemMapper::toResponse).toList();
    }

    @PatchMapping("/{id}")
    public InboxItemResponse update(@PathVariable UUID id, @RequestBody JsonNode patch, @AuthenticationPrincipal OrbitaUserDetails user) {
        return InboxItemMapper.toResponse(service.update(id, user.getId(), patch));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(@PathVariable UUID id, @AuthenticationPrincipal OrbitaUserDetails user) {
        service.remove(id, user.getId());
    }

    @PutMapping
    public List<InboxItemResponse> replaceAll(@RequestBody List<InboxItemCreateRequest> requests, @AuthenticationPrincipal OrbitaUserDetails user) {
        var entities = requests.stream().map(InboxItemMapper::toEntity).toList();
        service.replaceAll(user.getId(), entities);
        return service.list(user.getId()).stream().map(InboxItemMapper::toResponse).toList();
    }
}
