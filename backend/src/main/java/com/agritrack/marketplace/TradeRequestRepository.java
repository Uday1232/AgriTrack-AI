package com.agritrack.marketplace;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface TradeRequestRepository extends JpaRepository<TradeRequest, UUID>, JpaSpecificationExecutor<TradeRequest> {

    Optional<TradeRequest> findByIdAndBuyerId(UUID id, UUID buyerId);

    Optional<TradeRequest> findByIdAndFarmerId(UUID id, UUID farmerId);
}
