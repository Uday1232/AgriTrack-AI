package com.agritrack.common.review;

import java.util.Collection;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ReviewRepository extends JpaRepository<Review, UUID> {

    boolean existsByReviewerIdAndConsultationId(UUID reviewerId, UUID consultationId);

    boolean existsByReviewerIdAndTradeRequestId(UUID reviewerId, UUID tradeRequestId);

    List<Review> findTop5ByRevieweeIdOrderByCreatedAtDesc(UUID revieweeId);

    @Query("""
            SELECT r.consultationId
            FROM Review r
            WHERE r.reviewerId = :reviewerId
              AND r.consultationId IN :consultationIds
            """)
    Set<UUID> findReviewedConsultationIdsByReviewer(
            @Param("reviewerId") UUID reviewerId,
            @Param("consultationIds") Collection<UUID> consultationIds
    );

    @Query("""
            SELECT r.tradeRequestId
            FROM Review r
            WHERE r.reviewerId = :reviewerId
              AND r.tradeRequestId IN :tradeRequestIds
            """)
    Set<UUID> findReviewedTradeRequestIdsByReviewer(
            @Param("reviewerId") UUID reviewerId,
            @Param("tradeRequestIds") Collection<UUID> tradeRequestIds
    );

    @Query("""
            SELECT r.revieweeId AS revieweeId,
                   AVG(r.rating) AS averageRating,
                   COUNT(r) AS reviewCount
            FROM Review r
            WHERE r.revieweeId IN :revieweeIds
            GROUP BY r.revieweeId
            """)
    List<ReviewAggregateProjection> aggregateStatsByRevieweeIds(
            @Param("revieweeIds") Collection<UUID> revieweeIds
    );

    interface ReviewAggregateProjection {
        UUID getRevieweeId();

        Double getAverageRating();

        long getReviewCount();
    }
}
