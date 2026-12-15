package com.agritrack.schemes;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FarmerSchemeBookmarkRepository extends JpaRepository<FarmerSchemeBookmark, UUID> {

    List<FarmerSchemeBookmark> findAllByFarmerId(UUID farmerId);

    Optional<FarmerSchemeBookmark> findByFarmerIdAndSchemeId(UUID farmerId, UUID schemeId);
}
