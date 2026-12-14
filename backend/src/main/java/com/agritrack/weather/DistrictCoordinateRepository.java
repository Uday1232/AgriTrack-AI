package com.agritrack.weather;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DistrictCoordinateRepository extends JpaRepository<DistrictCoordinate, UUID> {

    Optional<DistrictCoordinate> findFirstByStateIgnoreCaseAndDistrictIgnoreCase(String state, String district);

    Optional<DistrictCoordinate> findFirstByDistrictIgnoreCase(String district);

    Optional<DistrictCoordinate> findFirstByStateIgnoreCaseOrderByDistrictAsc(String state);

    List<DistrictCoordinate> findAllByOrderByStateAscDistrictAsc();
}
