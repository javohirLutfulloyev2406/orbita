package uz.orbita.backend.domain.habitlog;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import uz.orbita.backend.security.OrbitaUserDetails;

@RestController
@RequestMapping("/api/habit-logs")
public class HabitLogController {

    private final HabitLogService service;

    public HabitLogController(HabitLogService service) {
        this.service = service;
    }

    @GetMapping
    public List<HabitLogResponse> list(@AuthenticationPrincipal OrbitaUserDetails user) {
        return service.list(user.getId()).stream().map(HabitLogMapper::toResponse).toList();
    }

    @GetMapping("/{id}")
    public HabitLogResponse get(@PathVariable UUID id, @AuthenticationPrincipal OrbitaUserDetails user) {
        return HabitLogMapper.toResponse(service.get(id, user.getId()));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public HabitLogResponse create(@RequestBody HabitLogCreateRequest request, @AuthenticationPrincipal OrbitaUserDetails user) {
        return HabitLogMapper.toResponse(service.create(HabitLogMapper.toEntity(request), user.getId()));
    }

    @PostMapping("/batch")
    @ResponseStatus(HttpStatus.CREATED)
    public List<HabitLogResponse> createMany(@RequestBody List<HabitLogCreateRequest> requests, @AuthenticationPrincipal OrbitaUserDetails user) {
        var entities = requests.stream().map(HabitLogMapper::toEntity).toList();
        return service.createMany(entities, user.getId()).stream().map(HabitLogMapper::toResponse).toList();
    }

    @PatchMapping("/{id}")
    public HabitLogResponse update(@PathVariable UUID id, @RequestBody JsonNode patch, @AuthenticationPrincipal OrbitaUserDetails user) {
        return HabitLogMapper.toResponse(service.update(id, user.getId(), patch));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(@PathVariable UUID id, @AuthenticationPrincipal OrbitaUserDetails user) {
        service.remove(id, user.getId());
    }

    @PutMapping
    public List<HabitLogResponse> replaceAll(@RequestBody List<HabitLogCreateRequest> requests, @AuthenticationPrincipal OrbitaUserDetails user) {
        var entities = requests.stream().map(HabitLogMapper::toEntity).toList();
        service.replaceAll(user.getId(), entities);
        return service.list(user.getId()).stream().map(HabitLogMapper::toResponse).toList();
    }
}
