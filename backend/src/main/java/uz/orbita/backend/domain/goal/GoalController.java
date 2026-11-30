package uz.orbita.backend.domain.goal;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import uz.orbita.backend.security.OrbitaUserDetails;

@RestController
@RequestMapping("/api/goals")
public class GoalController {

    private final GoalService service;

    public GoalController(GoalService service) {
        this.service = service;
    }

    @GetMapping
    public List<GoalResponse> list(@AuthenticationPrincipal OrbitaUserDetails user) {
        return service.list(user.getId()).stream().map(GoalMapper::toResponse).toList();
    }

    @GetMapping("/{id}")
    public GoalResponse get(@PathVariable UUID id, @AuthenticationPrincipal OrbitaUserDetails user) {
        return GoalMapper.toResponse(service.get(id, user.getId()));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public GoalResponse create(@RequestBody GoalCreateRequest request, @AuthenticationPrincipal OrbitaUserDetails user) {
        return GoalMapper.toResponse(service.create(GoalMapper.toEntity(request), user.getId()));
    }

    @PostMapping("/batch")
    @ResponseStatus(HttpStatus.CREATED)
    public List<GoalResponse> createMany(@RequestBody List<GoalCreateRequest> requests, @AuthenticationPrincipal OrbitaUserDetails user) {
        var entities = requests.stream().map(GoalMapper::toEntity).toList();
        return service.createMany(entities, user.getId()).stream().map(GoalMapper::toResponse).toList();
    }

    @PatchMapping("/{id}")
    public GoalResponse update(@PathVariable UUID id, @RequestBody JsonNode patch, @AuthenticationPrincipal OrbitaUserDetails user) {
        return GoalMapper.toResponse(service.update(id, user.getId(), patch));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(@PathVariable UUID id, @AuthenticationPrincipal OrbitaUserDetails user) {
        service.remove(id, user.getId());
    }

    @PutMapping
    public List<GoalResponse> replaceAll(@RequestBody List<GoalCreateRequest> requests, @AuthenticationPrincipal OrbitaUserDetails user) {
        var entities = requests.stream().map(GoalMapper::toEntity).toList();
        service.replaceAll(user.getId(), entities);
        return service.list(user.getId()).stream().map(GoalMapper::toResponse).toList();
    }
}
