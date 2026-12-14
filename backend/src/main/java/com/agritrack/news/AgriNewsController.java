package com.agritrack.news;

import com.agritrack.auth.AuthenticatedUser;
import com.agritrack.news.dto.AgriNewsItemResponse;
import com.agritrack.news.dto.CreateExpertAdvisoryRequest;
import com.agritrack.news.dto.NewsSyncResponse;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * Endpoints for role-filtered agri-news feeds, PIB RSS sync, and verified expert advisories.
 */
@RestController
@RequestMapping("/api/v1")
public class AgriNewsController {

    private final AgriNewsService agriNewsService;

    public AgriNewsController(AgriNewsService agriNewsService) {
        this.agriNewsService = agriNewsService;
    }

    @GetMapping("/news")
    @PreAuthorize("isAuthenticated()")
    public List<AgriNewsItemResponse> listNews(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam(required = false) AgriNewsTargetRole role,
            @RequestParam(required = false) AgriNewsCategory category,
            @RequestParam(required = false) String search
    ) {
        return agriNewsService.listNews(user.getId(), role, category, search);
    }

    @PostMapping("/news/sync")
    @PreAuthorize("isAuthenticated()")
    public NewsSyncResponse syncNews() {
        return agriNewsService.syncPibNews();
    }

    @PostMapping("/expert/news")
    @PreAuthorize("hasRole('EXPERT')")
    @ResponseStatus(HttpStatus.CREATED)
    public AgriNewsItemResponse publishExpertAdvisory(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody CreateExpertAdvisoryRequest request
    ) {
        return agriNewsService.publishExpertAdvisory(user.getId(), request);
    }
}
