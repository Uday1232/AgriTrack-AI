package com.agritrack.farmer;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface FarmerCropRepository extends JpaRepository<FarmerCrop, UUID>, JpaSpecificationExecutor<FarmerCrop> {

    Optional<FarmerCrop> findByIdAndFarmerId(UUID id, UUID farmerId);

    List<FarmerCrop> findAllByFarmerIdOrderByCreatedAtDesc(UUID farmerId);

    List<FarmerCrop> findAllByFarmerIdAndStatusOrderByCreatedAtDesc(UUID farmerId, CropStatus status);

    List<FarmerCrop> findAllByFarmerIdInOrderByCreatedAtDesc(Collection<UUID> farmerIds);
}
