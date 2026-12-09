package com.agritrack.expert;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ExpertProfileRepository extends JpaRepository<ExpertProfile, UUID> {

    Optional<ExpertProfile> findByUserId(UUID userId);

    List<ExpertProfile> findAllByAcceptingRequestsTrueOrderByExperienceYearsDesc();
}
