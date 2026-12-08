package com.agritrack.farmer;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FarmerCropRepository extends JpaRepository<FarmerCrop, UUID> {

    Optional<FarmerCrop> findByIdAndFarmerId(UUID id, UUID farmerId);

    List<FarmerCrop> findAllByFarmerIdOrderByCreatedAtDesc(UUID farmerId);

    List<FarmerCrop> findAllByFarmerIdAndStatusOrderByCreatedAtDesc(UUID farmerId, CropStatus status);
}
