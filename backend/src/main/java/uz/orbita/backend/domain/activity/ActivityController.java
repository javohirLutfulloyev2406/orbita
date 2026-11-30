package uz.orbita.backend.domain.activity;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import uz.orbita.backend.security.OrbitaUserDetails;

@RestController
@RequestMapping("/api/activities")
public class ActivityController {

    private final ActivityService service;

    public ActivityController(ActivityService service) {
        this.service = service;
    }

    @GetMapping
    public List<ActivityResponse> list(@AuthenticationPrincipal OrbitaUserDetails user) {
        return service.list(user.getId()).stream().map(ActivityMapper::toResponse).toList();
    }

    @GetMapping("/{id}")
    public ActivityResponse get(@PathVariable UUID id, @AuthenticationPrincipal OrbitaUserDetails user) {
        return ActivityMapper.toResponse(service.get(id, user.getId()));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ActivityResponse create(@RequestBody ActivityCreateRequest request, @AuthenticationPrincipal OrbitaUserDetails user) {
        return ActivityMapper.toResponse(service.create(ActivityMapper.toEntity(request), user.getId()));
    }

    @PostMapping("/batch")
    @ResponseStatus(HttpStatus.CREATED)
    public List<ActivityResponse> createMany(@RequestBody List<ActivityCreateRequest> requests, @AuthenticationPrincipal OrbitaUserDetails user) {
        var entities = requests.stream().map(ActivityMapper::toEntity).toList();
        return service.createMany(entities, user.getId()).stream().map(ActivityMapper::toResponse).toList();
    }

    @PatchMapping("/{id}")
    public ActivityResponse update(@PathVariable UUID id, @RequestBody JsonNode patch, @AuthenticationPrincipal OrbitaUserDetails user) {
        return ActivityMapper.toResponse(service.update(id, user.getId(), patch));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(@PathVariable UUID id, @AuthenticationPrincipal OrbitaUserDetails user) {
        service.remove(id, user.getId());
    }

    @PutMapping
    public List<ActivityResponse> replaceAll(@RequestBody List<ActivityCreateRequest> requests, @AuthenticationPrincipal OrbitaUserDetails user) {
        var entities = requests.stream().map(ActivityMapper::toEntity).toList();
        service.replaceAll(user.getId(), entities);
        return service.list(user.getId()).stream().map(ActivityMapper::toResponse).toList();
    }
}
