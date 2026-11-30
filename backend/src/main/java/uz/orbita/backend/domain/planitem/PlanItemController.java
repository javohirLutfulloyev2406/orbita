package uz.orbita.backend.domain.planitem;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import uz.orbita.backend.security.OrbitaUserDetails;

@RestController
@RequestMapping("/api/plan-items")
public class PlanItemController {

    private final PlanItemService service;

    public PlanItemController(PlanItemService service) {
        this.service = service;
    }

    @GetMapping
    public List<PlanItemResponse> list(@AuthenticationPrincipal OrbitaUserDetails user) {
        return service.list(user.getId()).stream().map(PlanItemMapper::toResponse).toList();
    }

    @GetMapping("/{id}")
    public PlanItemResponse get(@PathVariable UUID id, @AuthenticationPrincipal OrbitaUserDetails user) {
        return PlanItemMapper.toResponse(service.get(id, user.getId()));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PlanItemResponse create(@RequestBody PlanItemCreateRequest request, @AuthenticationPrincipal OrbitaUserDetails user) {
        return PlanItemMapper.toResponse(service.create(PlanItemMapper.toEntity(request), user.getId()));
    }

    @PostMapping("/batch")
    @ResponseStatus(HttpStatus.CREATED)
    public List<PlanItemResponse> createMany(@RequestBody List<PlanItemCreateRequest> requests, @AuthenticationPrincipal OrbitaUserDetails user) {
        var entities = requests.stream().map(PlanItemMapper::toEntity).toList();
        return service.createMany(entities, user.getId()).stream().map(PlanItemMapper::toResponse).toList();
    }

    @PatchMapping("/{id}")
    public PlanItemResponse update(@PathVariable UUID id, @RequestBody JsonNode patch, @AuthenticationPrincipal OrbitaUserDetails user) {
        return PlanItemMapper.toResponse(service.update(id, user.getId(), patch));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(@PathVariable UUID id, @AuthenticationPrincipal OrbitaUserDetails user) {
        service.remove(id, user.getId());
    }

    @PutMapping
    public List<PlanItemResponse> replaceAll(@RequestBody List<PlanItemCreateRequest> requests, @AuthenticationPrincipal OrbitaUserDetails user) {
        var entities = requests.stream().map(PlanItemMapper::toEntity).toList();
        service.replaceAll(user.getId(), entities);
        return service.list(user.getId()).stream().map(PlanItemMapper::toResponse).toList();
    }
}
