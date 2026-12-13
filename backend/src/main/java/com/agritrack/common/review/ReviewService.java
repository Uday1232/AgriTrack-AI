package com.agritrack.common.review;

import com.agritrack.auth.Role;
import com.agritrack.auth.User;
import com.agritrack.auth.UserRepository;
import com.agritrack.common.exception.BadRequestException;
import com.agritrack.common.exception.ResourceConflictException;
import com.agritrack.common.exception.ResourceNotFoundException;
import com.agritrack.common.review.ReviewRepository.ReviewAggregateProjection;
import com.agritrack.common.review.dto.CreateReviewRequest;
import com.agritrack.common.review.dto.ReviewItemResponse;
import com.agritrack.common.review.dto.TrustSummaryResponse;
import com.agritrack.common.review.dto.UserTrustStats;
import com.agritrack.expert.Consultation;
import com.agritrack.expert.ConsultationRepository;
import com.agritrack.expert.ConsultationStatus;
import com.agritrack.marketplace.TradeRequest;
import com.agritrack.marketplace.TradeRequestRepository;
import com.agritrack.marketplace.TradeRequestStatus;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Handles post-action ratings for completed consultations and accepted trades,
 * along with aggregated user trust scores.
 */
@Service
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final ConsultationRepository consultationRepository;
    private final TradeRequestRepository tradeRequestRepository;
    private final UserRepository userRepository;

    public ReviewService(
            ReviewRepository reviewRepository,
            ConsultationRepository consultationRepository,
            TradeRequestRepository tradeRequestRepository,
            UserRepository userRepository
    ) {
        this.reviewRepository = reviewRepository;
        this.consultationRepository = consultationRepository;
        this.tradeRequestRepository = tradeRequestRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public ReviewItemResponse createReview(UUID reviewerId, CreateReviewRequest request) {
        boolean hasConsultation = request.consultationId() != null;
        boolean hasTrade = request.tradeRequestId() != null;
        if (hasConsultation == hasTrade) {
            throw new BadRequestException(
                    "Exactly one of consultationId or tradeRequestId must be provided."
            );
        }

        UUID revieweeId;
        if (hasConsultation) {
            Consultation consultation = consultationRepository
                    .findByIdAndParticipant(request.consultationId(), reviewerId)
                    .orElseThrow(() -> new ResourceNotFoundException("Consultation not found."));

            if (consultation.getStatus() != ConsultationStatus.COMPLETED) {
                throw new BadRequestException("Only COMPLETED consultations can be rated.");
            }
            if (reviewRepository.existsByReviewerIdAndConsultationId(reviewerId, consultation.getId())) {
                throw new ResourceConflictException("You have already reviewed this consultation.");
            }
            revieweeId = consultation.getFarmerId().equals(reviewerId)
                    ? consultation.getExpertId()
                    : consultation.getFarmerId();
        } else {
            TradeRequest trade = tradeRequestRepository.findById(request.tradeRequestId())
                    .filter(t -> t.getFarmerId().equals(reviewerId) || t.getBuyerId().equals(reviewerId))
                    .orElseThrow(() -> new ResourceNotFoundException("Trade request not found."));

            if (trade.getStatus() != TradeRequestStatus.ACCEPTED) {
                throw new BadRequestException("Only ACCEPTED trade requests can be rated.");
            }
            if (reviewRepository.existsByReviewerIdAndTradeRequestId(reviewerId, trade.getId())) {
                throw new ResourceConflictException("You have already reviewed this trade request.");
            }
            revieweeId = trade.getFarmerId().equals(reviewerId)
                    ? trade.getBuyerId()
                    : trade.getFarmerId();
        }

        User reviewer = userRepository.findById(reviewerId)
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated user not found."));

        Review review = new Review();
        review.setReviewerId(reviewerId);
        review.setRevieweeId(revieweeId);
        review.setConsultationId(request.consultationId());
        review.setTradeRequestId(request.tradeRequestId());
        review.setRating(request.rating());
        review.setComment(trimToNull(request.comment()));

        Review saved = reviewRepository.save(review);
        return toReviewItem(saved, reviewer);
    }

    @Transactional(readOnly = true)
    public TrustSummaryResponse getTrustSummary(UUID userId) {
        userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));

        UserTrustStats stats = getTrustStatsForUsers(List.of(userId))
                .getOrDefault(userId, UserTrustStats.EMPTY);

        List<Review> recent = reviewRepository.findTop5ByRevieweeIdOrderByCreatedAtDesc(userId);
        if (recent.isEmpty()) {
            return new TrustSummaryResponse(userId, stats.averageRating(), stats.reviewCount(), List.of());
        }

        Set<UUID> reviewerIds = recent.stream()
                .map(Review::getReviewerId)
                .collect(Collectors.toSet());
        Map<UUID, User> reviewersById = userRepository.findAllById(reviewerIds).stream()
                .collect(Collectors.toMap(User::getId, Function.identity()));

        List<ReviewItemResponse> items = recent.stream()
                .map(r -> toReviewItem(r, reviewersById.get(r.getReviewerId())))
                .toList();

        return new TrustSummaryResponse(userId, stats.averageRating(), stats.reviewCount(), items);
    }

    @Transactional(readOnly = true)
    public Map<UUID, UserTrustStats> getTrustStatsForUsers(Collection<UUID> userIds) {
        if (userIds == null || userIds.isEmpty()) {
            return Map.of();
        }

        List<ReviewAggregateProjection> aggregates = reviewRepository.aggregateStatsByRevieweeIds(userIds);
        Map<UUID, UserTrustStats> statsByUserId = new HashMap<>(aggregates.size());
        for (ReviewAggregateProjection row : aggregates) {
            BigDecimal avg = row.getAverageRating() == null
                    ? UserTrustStats.EMPTY.averageRating()
                    : BigDecimal.valueOf(row.getAverageRating()).setScale(1, RoundingMode.HALF_UP);
            statsByUserId.put(row.getRevieweeId(), new UserTrustStats(avg, row.getReviewCount()));
        }
        return statsByUserId;
    }

    private ReviewItemResponse toReviewItem(Review review, User reviewer) {
        String firstName = extractFirstName(reviewer != null ? reviewer.getFullName() : null);
        Role role = reviewer != null ? reviewer.getRole() : Role.FARMER;
        return new ReviewItemResponse(
                review.getId(),
                firstName,
                role,
                review.getRating(),
                review.getComment(),
                review.getCreatedAt()
        );
    }

    private String extractFirstName(String fullName) {
        if (fullName == null) {
            return "Member";
        }
        String trimmed = fullName.trim();
        if (trimmed.isEmpty()) {
            return "Member";
        }
        int spaceIdx = trimmed.indexOf(' ');
        return spaceIdx > 0 ? trimmed.substring(0, spaceIdx) : trimmed;
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
