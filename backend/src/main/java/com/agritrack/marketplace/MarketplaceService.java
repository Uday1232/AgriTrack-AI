package com.agritrack.marketplace;

import com.agritrack.auth.Role;
import com.agritrack.auth.User;
import com.agritrack.auth.UserRepository;
import com.agritrack.common.exception.BadRequestException;
import com.agritrack.common.exception.ResourceNotFoundException;
import com.agritrack.common.notification.NotificationType;
import com.agritrack.common.notification.event.TradeNotificationEvent;
import com.agritrack.common.review.ReviewRepository;
import com.agritrack.common.review.ReviewService;
import com.agritrack.common.review.dto.UserTrustStats;
import com.agritrack.farmer.CropStatus;
import com.agritrack.farmer.FarmerCrop;
import com.agritrack.farmer.FarmerCropRepository;
import com.agritrack.marketplace.dto.BuyerCounterActionPayload;
import com.agritrack.marketplace.dto.CreateTradeRequestPayload;
import com.agritrack.marketplace.dto.FarmerTradeActionPayload;
import com.agritrack.marketplace.dto.MarketplaceFarmerSummary;
import com.agritrack.marketplace.dto.MarketplaceListingResponse;
import com.agritrack.marketplace.dto.TradeRequestResponse;
import jakarta.persistence.criteria.Predicate;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Coordinates buyer harvest discovery, farmer directory search, and trade/production negotiation.
 */
@Service
public class MarketplaceService {

    private static final List<CropStatus> DISCOVERABLE_STATUSES = List.of(
            CropStatus.GROWING,
            CropStatus.HARVESTED
    );

    private final TradeRequestRepository tradeRequestRepository;
    private final FarmerCropRepository farmerCropRepository;
    private final UserRepository userRepository;
    private final ReviewRepository reviewRepository;
    private final ReviewService reviewService;
    private final ApplicationEventPublisher eventPublisher;

    public MarketplaceService(
            TradeRequestRepository tradeRequestRepository,
            FarmerCropRepository farmerCropRepository,
            UserRepository userRepository,
            ReviewRepository reviewRepository,
            ReviewService reviewService,
            ApplicationEventPublisher eventPublisher
    ) {
        this.tradeRequestRepository = tradeRequestRepository;
        this.farmerCropRepository = farmerCropRepository;
        this.userRepository = userRepository;
        this.reviewRepository = reviewRepository;
        this.reviewService = reviewService;
        this.eventPublisher = eventPublisher;
    }

    @Transactional(readOnly = true)
    public List<MarketplaceListingResponse> listHarvestListings(
            String crop,
            String state,
            String district,
            CropStatus status
    ) {
        if (status == CropStatus.PLANNED) {
            throw new BadRequestException("Only GROWING or HARVESTED crops are discoverable in the marketplace.");
        }

        Specification<FarmerCrop> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            } else {
                predicates.add(root.get("status").in(DISCOVERABLE_STATUSES));
            }
            if (crop != null) {
                predicates.add(cb.like(cb.lower(root.get("cropName")), "%" + crop.toLowerCase() + "%"));
            }
            if (state != null) {
                predicates.add(cb.equal(cb.lower(root.get("state")), state.toLowerCase()));
            }
            if (district != null) {
                predicates.add(cb.equal(cb.lower(root.get("district")), district.toLowerCase()));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };

        List<FarmerCrop> crops = farmerCropRepository.findAll(
                spec,
                Sort.by(Sort.Direction.DESC, "createdAt")
        );
        if (crops.isEmpty()) {
            return List.of();
        }

        Set<UUID> farmerIds = crops.stream().map(FarmerCrop::getFarmerId).collect(Collectors.toSet());
        Map<UUID, User> farmersById = userRepository.findAllById(farmerIds).stream()
                .collect(Collectors.toMap(User::getId, Function.identity()));

        return crops.stream().map(c -> {
            User farmer = farmersById.get(c.getFarmerId());
            return new MarketplaceListingResponse(
                    c.getId(),
                    c.getFarmerId(),
                    farmer != null ? farmer.getFullName() : "Farmer",
                    c.getState(),
                    c.getDistrict(),
                    c.getCropName(),
                    c.getVariety(),
                    c.getAreaAcres(),
                    c.getExpectedYieldQuintal(),
                    c.getActualYieldQuintal(),
                    c.getExpectedHarvestDate(),
                    c.getActualHarvestDate(),
                    c.getStatus()
            );
        }).toList();
    }

    @Transactional(readOnly = true)
    public List<MarketplaceFarmerSummary> listFarmers(String state, String district, String search) {
        List<User> farmers = userRepository.findAllByRoleOrderByFullNameAsc(Role.FARMER);
        if (farmers.isEmpty()) {
            return List.of();
        }

        List<UUID> farmerIds = farmers.stream().map(User::getId).toList();
        Map<UUID, List<FarmerCrop>> cropsByFarmer = farmerCropRepository
                .findAllByFarmerIdInOrderByCreatedAtDesc(farmerIds)
                .stream()
                .collect(Collectors.groupingBy(FarmerCrop::getFarmerId));
        Map<UUID, UserTrustStats> statsByFarmerId = reviewService.getTrustStatsForUsers(farmerIds);

        String stateNeedle = normalizeLower(state);
        String districtNeedle = normalizeLower(district);
        String searchNeedle = normalizeLower(search);

        return farmers.stream()
                .filter(f -> stateNeedle == null || equalsIgnoreCase(f.getState(), stateNeedle))
                .filter(f -> districtNeedle == null || equalsIgnoreCase(f.getDistrict(), districtNeedle))
                .map(f -> {
                    List<FarmerCrop> farmerCrops = cropsByFarmer.getOrDefault(f.getId(), List.of());
                    List<String> specialties = farmerCrops.stream()
                            .map(FarmerCrop::getCropName)
                            .distinct()
                            .toList();
                    int activeCount = (int) farmerCrops.stream()
                            .filter(c -> c.getStatus() != CropStatus.HARVESTED)
                            .count();
                    UserTrustStats trustStats = statsByFarmerId.getOrDefault(f.getId(), UserTrustStats.EMPTY);
                    return new MarketplaceFarmerSummary(
                            f.getId(),
                            f.getFullName(),
                            f.getState(),
                            f.getDistrict(),
                            specialties,
                            activeCount,
                            trustStats.averageRating(),
                            trustStats.reviewCount()
                    );
                })
                .filter(summary -> matchesFarmerSearch(summary, searchNeedle))
                .toList();
    }

    @Transactional
    public TradeRequestResponse createTradeRequest(UUID buyerId, CreateTradeRequestPayload payload) {
        UUID resolvedFarmerId;
        UUID resolvedCropId = payload.farmerCropId();
        String resolvedCropName;
        String resolvedVariety = trimToNull(payload.variety());

        if (payload.requestType() == TradeRequestType.READY_STOCK) {
            if (resolvedCropId == null) {
                throw new BadRequestException("farmerCropId is required for READY_STOCK requests.");
            }
            FarmerCrop crop = farmerCropRepository.findById(resolvedCropId)
                    .orElseThrow(() -> new ResourceNotFoundException("Crop listing not found."));
            if (crop.getStatus() == CropStatus.PLANNED) {
                throw new BadRequestException("Cannot place a READY_STOCK offer on a PLANNED crop.");
            }
            if (payload.farmerId() != null && !payload.farmerId().equals(crop.getFarmerId())) {
                throw new ResourceNotFoundException("Crop listing not found for the specified farmer.");
            }
            resolvedFarmerId = crop.getFarmerId();
            resolvedCropName = trimToNull(payload.cropName()) != null
                    ? payload.cropName().trim()
                    : crop.getCropName();
            if (resolvedVariety == null) {
                resolvedVariety = crop.getVariety();
            }
        } else {
            if (payload.farmerId() == null) {
                throw new BadRequestException("farmerId is required for PRODUCTION_DEMAND requests.");
            }
            if (trimToNull(payload.cropName()) == null) {
                throw new BadRequestException("cropName is required for PRODUCTION_DEMAND requests.");
            }
            User farmer = userRepository.findById(payload.farmerId())
                    .filter(u -> u.getRole() == Role.FARMER)
                    .orElseThrow(() -> new ResourceNotFoundException("Farmer not found."));
            resolvedFarmerId = farmer.getId();
            resolvedCropName = payload.cropName().trim();

            if (resolvedCropId != null) {
                farmerCropRepository.findByIdAndFarmerId(resolvedCropId, resolvedFarmerId)
                        .orElseThrow(() -> new ResourceNotFoundException("Crop not found for this farmer."));
            }
        }

        if (buyerId.equals(resolvedFarmerId)) {
            throw new BadRequestException("Cannot send a trade request to yourself.");
        }

        TradeRequest entity = new TradeRequest();
        entity.setBuyerId(buyerId);
        entity.setFarmerId(resolvedFarmerId);
        entity.setFarmerCropId(resolvedCropId);
        entity.setRequestType(payload.requestType());
        entity.setCropName(resolvedCropName);
        entity.setVariety(resolvedVariety);
        entity.setQuantityQuintal(payload.quantityQuintal());
        entity.setOfferedPricePerQuintal(payload.offeredPricePerQuintal());
        entity.setTargetDeliveryDate(payload.targetDeliveryDate());
        entity.setBuyerMessage(trimToNull(payload.buyerMessage()));
        entity.setStatus(TradeRequestStatus.PENDING);

        TradeRequest saved = tradeRequestRepository.save(entity);
        TradeRequestResponse response = toResponses(List.of(saved), buyerId).getFirst();

        String offerKind = saved.getRequestType() == TradeRequestType.READY_STOCK
                ? "Purchase offer"
                : "Production demand";
        eventPublisher.publishEvent(new TradeNotificationEvent(
                saved.getFarmerId(),
                NotificationType.TRADE_OFFER,
                offerKind + " for " + saved.getCropName(),
                response.buyerName() + " offered ₹" + saved.getOfferedPricePerQuintal()
                        + "/qtl for " + saved.getQuantityQuintal() + " qtl of " + saved.getCropName() + ".",
                "/farmer/requests"
        ));

        return response;
    }

    @Transactional(readOnly = true)
    public List<TradeRequestResponse> listBuyerRequests(
            UUID buyerId,
            TradeRequestType type,
            TradeRequestStatus status
    ) {
        return listTradeRequests("buyerId", buyerId, type, status);
    }

    @Transactional(readOnly = true)
    public List<TradeRequestResponse> listFarmerRequests(
            UUID farmerId,
            TradeRequestType type,
            TradeRequestStatus status
    ) {
        return listTradeRequests("farmerId", farmerId, type, status);
    }

    @Transactional
    public TradeRequestResponse respondAsBuyer(
            UUID buyerId,
            UUID requestId,
            BuyerCounterActionPayload payload
    ) {
        TradeRequest trade = tradeRequestRepository.findByIdAndBuyerId(requestId, buyerId)
                .orElseThrow(() -> new ResourceNotFoundException("Trade request not found."));

        switch (payload.action()) {
            case ACCEPT_COUNTER -> {
                if (trade.getStatus() != TradeRequestStatus.NEGOTIATING
                        || trade.getCounterPricePerQuintal() == null) {
                    throw new BadRequestException(
                            "Can only accept a counter offer when request status is NEGOTIATING."
                    );
                }
                trade.setStatus(TradeRequestStatus.ACCEPTED);
                trade.setAgreedPricePerQuintal(trade.getCounterPricePerQuintal());
            }
            case CANCEL -> {
                if (trade.getStatus() != TradeRequestStatus.PENDING
                        && trade.getStatus() != TradeRequestStatus.NEGOTIATING) {
                    throw new BadRequestException(
                            "Cannot cancel a trade request with status " + trade.getStatus() + "."
                    );
                }
                trade.setStatus(TradeRequestStatus.CANCELLED);
            }
        }

        TradeRequest saved = tradeRequestRepository.save(trade);
        TradeRequestResponse response = toResponses(List.of(saved), buyerId).getFirst();

        String title = payload.action() == BuyerCounterActionPayload.BuyerAction.ACCEPT_COUNTER
                ? "Counter-offer accepted for " + saved.getCropName()
                : "Trade request cancelled for " + saved.getCropName();
        String msg = payload.action() == BuyerCounterActionPayload.BuyerAction.ACCEPT_COUNTER
                ? response.buyerName() + " accepted your counter-offer at ₹" + saved.getAgreedPricePerQuintal() + "/qtl."
                : response.buyerName() + " cancelled their trade request for " + saved.getCropName() + ".";
        eventPublisher.publishEvent(new TradeNotificationEvent(
                saved.getFarmerId(),
                NotificationType.TRADE_UPDATE,
                title,
                msg,
                "/farmer/requests"
        ));

        return response;
    }

    @Transactional
    public TradeRequestResponse decideAsFarmer(
            UUID farmerId,
            UUID requestId,
            FarmerTradeActionPayload payload
    ) {
        TradeRequest trade = tradeRequestRepository.findByIdAndFarmerId(requestId, farmerId)
                .orElseThrow(() -> new ResourceNotFoundException("Trade request not found."));

        switch (payload.action()) {
            case ACCEPT -> {
                if (trade.getStatus() != TradeRequestStatus.PENDING) {
                    throw new BadRequestException(
                            "Only PENDING requests can be accepted directly (current status: "
                                    + trade.getStatus() + ")."
                    );
                }
                trade.setStatus(TradeRequestStatus.ACCEPTED);
                trade.setAgreedPricePerQuintal(trade.getOfferedPricePerQuintal());
            }
            case COUNTER -> {
                if (trade.getStatus() != TradeRequestStatus.PENDING) {
                    throw new BadRequestException(
                            "Only PENDING requests can be countered (current status: "
                                    + trade.getStatus() + ")."
                    );
                }
                if (payload.counterPricePerQuintal() == null
                        || payload.counterPricePerQuintal().compareTo(BigDecimal.ZERO) <= 0) {
                    throw new BadRequestException("A positive counterPricePerQuintal is required to counter.");
                }
                trade.setStatus(TradeRequestStatus.NEGOTIATING);
                trade.setCounterPricePerQuintal(payload.counterPricePerQuintal());
            }
            case REJECT -> {
                if (trade.getStatus() != TradeRequestStatus.PENDING
                        && trade.getStatus() != TradeRequestStatus.NEGOTIATING) {
                    throw new BadRequestException(
                            "Cannot reject a trade request with status " + trade.getStatus() + "."
                    );
                }
                trade.setStatus(TradeRequestStatus.REJECTED);
            }
        }

        String note = trimToNull(payload.farmerResponseNote());
        if (note != null) {
            trade.setFarmerResponseNote(note);
        }

        TradeRequest saved = tradeRequestRepository.save(trade);
        TradeRequestResponse response = toResponses(List.of(saved), farmerId).getFirst();

        String title;
        String msg;
        switch (payload.action()) {
            case ACCEPT -> {
                title = "Trade offer accepted for " + saved.getCropName();
                msg = response.farmerName() + " accepted your offer at ₹" + saved.getAgreedPricePerQuintal() + "/qtl.";
            }
            case COUNTER -> {
                title = "Counter-offer received for " + saved.getCropName();
                msg = response.farmerName() + " proposed ₹" + saved.getCounterPricePerQuintal() + "/qtl for " + saved.getCropName() + ".";
            }
            case REJECT -> {
                title = "Trade offer declined for " + saved.getCropName();
                msg = response.farmerName() + " declined your request for " + saved.getCropName() + ".";
            }
            default -> throw new IllegalStateException("Unexpected action: " + payload.action());
        }
        eventPublisher.publishEvent(new TradeNotificationEvent(
                saved.getBuyerId(),
                NotificationType.TRADE_UPDATE,
                title,
                msg,
                "/buyer"
        ));

        return response;
    }

    private List<TradeRequestResponse> listTradeRequests(
            String ownerField,
            UUID ownerId,
            TradeRequestType type,
            TradeRequestStatus status
    ) {
        Specification<TradeRequest> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get(ownerField), ownerId));
            if (type != null) {
                predicates.add(cb.equal(root.get("requestType"), type));
            }
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };

        List<TradeRequest> rows = tradeRequestRepository.findAll(
                spec,
                Sort.by(Sort.Direction.DESC, "createdAt")
        );
        return toResponses(rows, ownerId);
    }

    private List<TradeRequestResponse> toResponses(List<TradeRequest> requests, UUID currentUserId) {
        if (requests.isEmpty()) {
            return List.of();
        }

        Set<UUID> userIds = new HashSet<>();
        List<UUID> requestIds = requests.stream().map(TradeRequest::getId).toList();
        for (TradeRequest r : requests) {
            userIds.add(r.getBuyerId());
            userIds.add(r.getFarmerId());
        }

        Map<UUID, User> usersById = userRepository.findAllById(userIds).stream()
                .collect(Collectors.toMap(User::getId, Function.identity()));
        Set<UUID> reviewedIds = currentUserId == null
                ? Set.of()
                : reviewRepository.findReviewedTradeRequestIdsByReviewer(currentUserId, requestIds);

        return requests.stream().map(r -> {
            User buyer = usersById.get(r.getBuyerId());
            User farmer = usersById.get(r.getFarmerId());

            BigDecimal activePrice = r.getAgreedPricePerQuintal() != null
                    ? r.getAgreedPricePerQuintal()
                    : (r.getCounterPricePerQuintal() != null
                            ? r.getCounterPricePerQuintal()
                            : r.getOfferedPricePerQuintal());

            BigDecimal estimatedDealValue = r.getQuantityQuintal()
                    .multiply(activePrice)
                    .setScale(2, RoundingMode.HALF_UP);

            return new TradeRequestResponse(
                    r.getId(),
                    r.getRequestType(),
                    r.getStatus(),
                    r.getBuyerId(),
                    buyer != null ? buyer.getFullName() : "Buyer",
                    buyer != null ? buyer.getState() : null,
                    buyer != null ? buyer.getDistrict() : null,
                    r.getFarmerId(),
                    farmer != null ? farmer.getFullName() : "Farmer",
                    farmer != null ? farmer.getState() : null,
                    farmer != null ? farmer.getDistrict() : null,
                    r.getFarmerCropId(),
                    r.getCropName(),
                    r.getVariety(),
                    r.getQuantityQuintal(),
                    r.getOfferedPricePerQuintal(),
                    r.getCounterPricePerQuintal(),
                    r.getAgreedPricePerQuintal(),
                    estimatedDealValue,
                    r.getTargetDeliveryDate(),
                    r.getBuyerMessage(),
                    r.getFarmerResponseNote(),
                    r.getCreatedAt(),
                    r.getUpdatedAt(),
                    reviewedIds.contains(r.getId())
            );
        }).toList();
    }

    private boolean matchesFarmerSearch(MarketplaceFarmerSummary summary, String searchNeedle) {
        if (searchNeedle == null) {
            return true;
        }
        return contains(summary.fullName(), searchNeedle)
                || contains(summary.state(), searchNeedle)
                || contains(summary.district(), searchNeedle)
                || summary.cropSpecialties().stream().anyMatch(c -> contains(c, searchNeedle));
    }

    private boolean contains(String haystack, String needle) {
        return haystack != null && haystack.toLowerCase().contains(needle);
    }

    private boolean equalsIgnoreCase(String value, String lowerNeedle) {
        return value != null && value.trim().toLowerCase().equals(lowerNeedle);
    }

    private String normalizeLower(String value) {
        String trimmed = trimToNull(value);
        return trimmed == null ? null : trimmed.toLowerCase();
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
