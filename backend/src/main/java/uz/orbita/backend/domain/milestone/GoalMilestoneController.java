package uz.orbita.backend.domain.milestone;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import uz.orbita.backend.security.OrbitaUserDetails;

@RestController
@RequestMapping("/api/milestones")
public class GoalMilestoneController {

    private final GoalMilestoneService service;

    public GoalMilestoneController(GoalMilestoneService service) {
        this.service = service;
    }

    @GetMapping
    public List<GoalMilestoneResponse> list(@AuthenticationPrincipal OrbitaUserDetails user) {
        return service.list(user.getId()).stream().map(GoalMilestoneMapper::toResponse).toList();
    }

    @GetMapping("/{id}")
    public GoalMilestoneResponse get(@PathVariable UUID id, @AuthenticationPrincipal OrbitaUserDetails user) {
        return GoalMilestoneMapper.toResponse(service.get(id, user.getId()));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public GoalMilestoneResponse create(@RequestBody GoalMilestoneCreateRequest request, @AuthenticationPrincipal OrbitaUserDetails user) {
        return GoalMilestoneMapper.toResponse(service.create(GoalMilestoneMapper.toEntity(request), user.getId()));
    }

    @PostMapping("/batch")
    @ResponseStatus(HttpStatus.CREATED)
    public List<GoalMilestoneResponse> createMany(@RequestBody List<GoalMilestoneCreateRequest> requests, @AuthenticationPrincipal OrbitaUserDetails user) {
        var entities = requests.stream().map(GoalMilestoneMapper::toEntity).toList();
        return service.createMany(entities, user.getId()).stream().map(GoalMilestoneMapper::toResponse).toList();
    }

    @PatchMapping("/{id}")
    public GoalMilestoneResponse update(@PathVariable UUID id, @RequestBody JsonNode patch, @AuthenticationPrincipal OrbitaUserDetails user) {
        return GoalMilestoneMapper.toResponse(service.update(id, user.getId(), patch));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(@PathVariable UUID id, @AuthenticationPrincipal OrbitaUserDetails user) {
        service.remove(id, user.getId());
    }

    @PutMapping
    public List<GoalMilestoneResponse> replaceAll(@RequestBody List<GoalMilestoneCreateRequest> requests, @AuthenticationPrincipal OrbitaUserDetails user) {
        var entities = requests.stream().map(GoalMilestoneMapper::toEntity).toList();
        service.replaceAll(user.getId(), entities);
        return service.list(user.getId()).stream().map(GoalMilestoneMapper::toResponse).toList();
    }
}
