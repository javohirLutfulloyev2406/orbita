package uz.orbita.backend.domain.data;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import uz.orbita.backend.security.OrbitaUserDetails;

@RestController
@RequestMapping("/api/data")
public class DataController {

    private final DataReplaceAllService service;

    public DataController(DataReplaceAllService service) {
        this.service = service;
    }

    @PostMapping("/replace-all")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void replaceAll(@RequestBody DataReplaceAllRequest request, @AuthenticationPrincipal OrbitaUserDetails user) {
        service.replaceAll(user.getId(), request);
    }
}
