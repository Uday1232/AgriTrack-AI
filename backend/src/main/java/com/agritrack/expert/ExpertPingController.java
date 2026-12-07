package com.agritrack.expert;

import com.agritrack.auth.AuthenticatedUser;
import com.agritrack.common.dto.RolePingResponse;
import java.time.Instant;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/expert")
public class ExpertPingController {

    @GetMapping("/ping")
    @PreAuthorize("hasRole('EXPERT')")
    public RolePingResponse ping(@AuthenticationPrincipal AuthenticatedUser user) {
        return new RolePingResponse("ok", user.getRole().name(), user.getId(), Instant.now());
    }
}
