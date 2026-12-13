package com.agritrack.mandi;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PriceAlertRepository extends JpaRepository<PriceAlert, UUID> {

    List<PriceAlert> findAllByFarmerIdOrderByCreatedAtDesc(UUID farmerId);

    Optional<PriceAlert> findByIdAndFarmerId(UUID id, UUID farmerId);

    List<PriceAlert> findAllByActiveTrue();
}
