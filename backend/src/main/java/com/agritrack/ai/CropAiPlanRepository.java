package com.agritrack.ai;

import com.agritrack.auth.LanguagePreference;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CropAiPlanRepository extends JpaRepository<CropAiPlan, UUID> {

    Optional<CropAiPlan> findFirstByCropIdAndFarmerIdAndLanguageOrderByGeneratedAtDesc(
            UUID cropId,
            UUID farmerId,
            LanguagePreference language
    );

    Optional<CropAiPlan> findFirstByCropIdAndFarmerIdOrderByGeneratedAtDesc(UUID cropId, UUID farmerId);

    List<CropAiPlan> findAllByCropIdAndFarmerIdOrderByGeneratedAtDesc(UUID cropId, UUID farmerId);
}
