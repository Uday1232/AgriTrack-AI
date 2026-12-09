package com.agritrack.expert;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ConsultationRepository extends JpaRepository<Consultation, UUID> {

    Optional<Consultation> findByIdAndFarmerId(UUID id, UUID farmerId);

    Optional<Consultation> findByIdAndExpertId(UUID id, UUID expertId);

    @Query("SELECT c FROM Consultation c WHERE c.id = :id AND (c.farmerId = :userId OR c.expertId = :userId)")
    Optional<Consultation> findByIdAndParticipant(@Param("id") UUID id, @Param("userId") UUID userId);

    List<Consultation> findAllByFarmerIdOrderByCreatedAtDesc(UUID farmerId);

    List<Consultation> findAllByFarmerIdAndStatusOrderByCreatedAtDesc(UUID farmerId, ConsultationStatus status);

    List<Consultation> findAllByExpertIdOrderByCreatedAtDesc(UUID expertId);

    List<Consultation> findAllByExpertIdAndStatusOrderByCreatedAtDesc(UUID expertId, ConsultationStatus status);
}
