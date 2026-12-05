package uz.orbita.backend.domain.timesession;

import java.time.ZoneId;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import uz.orbita.backend.security.OrbitaUserDetails;

@RestController
@RequestMapping("/api/time-sessions")
public class TimeSessionController {
    private final TimeSessionService service;

    public TimeSessionController(TimeSessionService service) { this.service = service; }

    @PostMapping("/start")
    @ResponseStatus(HttpStatus.CREATED)
    public TimeSessionResponse start(@RequestBody TimeSessionStartRequest request, @AuthenticationPrincipal OrbitaUserDetails user) {
        return service.start(request.taskId(), user.getId());
    }

    @PostMapping("/{id}/pause")
    public TimeSessionResponse pause(@PathVariable UUID id, @AuthenticationPrincipal OrbitaUserDetails user) {
        return service.pause(id, user.getId());
    }

    @PostMapping("/{id}/resume")
    public TimeSessionResponse resume(@PathVariable UUID id, @AuthenticationPrincipal OrbitaUserDetails user) {
        return service.resume(id, user.getId());
    }

    @PostMapping("/{id}/stop")
    public TimeSessionResponse stop(@PathVariable UUID id, @AuthenticationPrincipal OrbitaUserDetails user) {
        return service.stop(id, user.getId());
    }

    @GetMapping("/active")
    public TimeSessionResponse active(@AuthenticationPrincipal OrbitaUserDetails user) {
        return service.active(user.getId());
    }

    @GetMapping("/task/{taskId}")
    public List<TimeSessionResponse> taskSessions(@PathVariable UUID taskId, @AuthenticationPrincipal OrbitaUserDetails user) {
        return service.forTask(taskId, user.getId());
    }

    @GetMapping("/summary")
    public TimeSessionSummary summary(@RequestParam(required = false) String timeZone, @AuthenticationPrincipal OrbitaUserDetails user) {
        return service.summary(user.getId(), TimeSessionService.resolveZone(timeZone));
    }

    @GetMapping("/daily")
    public List<TimeSessionDailyPoint> daily(@RequestParam(required = false) String timeZone,
            @RequestParam(defaultValue = "30") int days, @AuthenticationPrincipal OrbitaUserDetails user) {
        ZoneId zone = TimeSessionService.resolveZone(timeZone);
        int clamped = Math.max(1, Math.min(days, 90));
        return service.daily(user.getId(), zone, clamped);
    }
}
