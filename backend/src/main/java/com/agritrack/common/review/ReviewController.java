package com.agritrack.common.review;

import com.agritrack.auth.AuthenticatedUser;
import com.agritrack.common.review.dto.CreateReviewRequest;
import com.agritrack.common.review.dto.ReviewItemResponse;
import com.agritrack.common.review.dto.TrustSummaryResponse;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * Authenticated endpoints for submitting post-action reviews and reading user trust summaries.
 */
@RestController
@RequestMapping("/api/v1")
@PreAuthorize("hasAnyRole('FARMER', 'EXPERT', 'BUYER')")
public class ReviewController {

    private final ReviewService reviewService;

    public ReviewController(ReviewService reviewService) {
        this.reviewService = reviewService;
    }

    @PostMapping("/reviews")
    @ResponseStatus(HttpStatus.CREATED)
    public ReviewItemResponse submitReview(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody CreateReviewRequest request
    ) {
        return reviewService.createReview(user.getId(), request);
    }

    @GetMapping("/users/{userId}/trust-summary")
    public TrustSummaryResponse getTrustSummary(@PathVariable UUID userId) {
        return reviewService.getTrustSummary(userId);
    }
}
