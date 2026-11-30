package uz.orbita.backend.domain.reflection;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import uz.orbita.backend.security.OrbitaUserDetails;

@RestController
@RequestMapping("/api/reflections")
public class DailyReflectionController {

    private final DailyReflectionService service;

    public DailyReflectionController(DailyReflectionService service) {
        this.service = service;
    }

    @GetMapping
    public List<DailyReflectionResponse> list(@AuthenticationPrincipal OrbitaUserDetails user) {
        return service.list(user.getId()).stream().map(DailyReflectionMapper::toResponse).toList();
    }

    @GetMapping("/{id}")
    public DailyReflectionResponse get(@PathVariable UUID id, @AuthenticationPrincipal OrbitaUserDetails user) {
        return DailyReflectionMapper.toResponse(service.get(id, user.getId()));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public DailyReflectionResponse create(@RequestBody DailyReflectionCreateRequest request, @AuthenticationPrincipal OrbitaUserDetails user) {
        return DailyReflectionMapper.toResponse(service.create(DailyReflectionMapper.toEntity(request), user.getId()));
    }

    @PostMapping("/batch")
    @ResponseStatus(HttpStatus.CREATED)
    public List<DailyReflectionResponse> createMany(@RequestBody List<DailyReflectionCreateRequest> requests, @AuthenticationPrincipal OrbitaUserDetails user) {
        var entities = requests.stream().map(DailyReflectionMapper::toEntity).toList();
        return service.createMany(entities, user.getId()).stream().map(DailyReflectionMapper::toResponse).toList();
    }

    @PatchMapping("/{id}")
    public DailyReflectionResponse update(@PathVariable UUID id, @RequestBody JsonNode patch, @AuthenticationPrincipal OrbitaUserDetails user) {
        return DailyReflectionMapper.toResponse(service.update(id, user.getId(), patch));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(@PathVariable UUID id, @AuthenticationPrincipal OrbitaUserDetails user) {
        service.remove(id, user.getId());
    }

    @PutMapping
    public List<DailyReflectionResponse> replaceAll(@RequestBody List<DailyReflectionCreateRequest> requests, @AuthenticationPrincipal OrbitaUserDetails user) {
        var entities = requests.stream().map(DailyReflectionMapper::toEntity).toList();
        service.replaceAll(user.getId(), entities);
        return service.list(user.getId()).stream().map(DailyReflectionMapper::toResponse).toList();
    }
}
