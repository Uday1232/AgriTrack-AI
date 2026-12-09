package com.agritrack.mandi;

import com.agritrack.common.exception.BadRequestException;
import com.agritrack.mandi.MandiPriceRepository.MandiTrendProjection;
import com.agritrack.mandi.dto.MandiFiltersResponse;
import com.agritrack.mandi.dto.MandiMarketHighlight;
import com.agritrack.mandi.dto.MandiPriceResponse;
import com.agritrack.mandi.dto.MandiPricesPageResponse;
import com.agritrack.mandi.dto.MandiSummaryStats;
import com.agritrack.mandi.dto.MandiTrendPoint;
import com.agritrack.mandi.dto.MandiTrendsResponse;
import jakarta.persistence.EntityManager;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Read, filter, aggregate, and trend service for cached All-India mandi prices.
 */
@Service
@Transactional(readOnly = true)
public class MandiService {

    private final MandiPriceRepository mandiPriceRepository;
    private final EntityManager entityManager;

    public MandiService(MandiPriceRepository mandiPriceRepository, EntityManager entityManager) {
        this.mandiPriceRepository = mandiPriceRepository;
        this.entityManager = entityManager;
    }

    @Cacheable(
            cacheNames = MandiConfig.CACHE_MANDI_PRICES,
            key = "(#state ?: '') + '|' + (#district ?: '') + '|' + (#commodity ?: '') + '|' + (#search ?: '') + '|' + #page + '|' + #size"
    )
    public MandiPricesPageResponse getPrices(
            String state,
            String district,
            String commodity,
            String search,
            int page,
            int size
    ) {
        Specification<MandiPrice> spec = buildFilterSpecification(state, district, commodity, search);
        Sort sort = Sort.by(Sort.Direction.DESC, "arrivalDate")
                .and(Sort.by(Sort.Direction.DESC, "modalPrice"));

        Page<MandiPrice> resultPage = mandiPriceRepository.findAll(spec, PageRequest.of(page, size, sort));
        List<MandiPriceResponse> items = resultPage.getContent().stream()
                .map(MandiPriceResponse::from)
                .toList();

        MandiSummaryStats summary = computeSummaryStats(spec);
        Instant lastSyncedAt = mandiPriceRepository.findTopByOrderByFetchedAtDesc()
                .map(MandiPrice::getFetchedAt)
                .orElse(null);

        boolean hasLiveRows = mandiPriceRepository.existsBySource(MandiSource.DATA_GOV_IN);
        String dataSource = hasLiveRows ? "LIVE" : "SEED";

        return new MandiPricesPageResponse(
                items,
                resultPage.getNumber(),
                resultPage.getSize(),
                resultPage.getTotalElements(),
                resultPage.getTotalPages(),
                summary,
                lastSyncedAt,
                dataSource
        );
    }

    @Cacheable(
            cacheNames = MandiConfig.CACHE_MANDI_FILTERS,
            key = "#state == null ? 'ALL' : #state.toLowerCase()"
    )
    public MandiFiltersResponse getFilters(String state) {
        List<String> states = mandiPriceRepository.findDistinctStates();
        List<String> districts = state != null
                ? mandiPriceRepository.findDistinctDistrictsByState(state)
                : mandiPriceRepository.findDistinctDistricts();
        List<String> commodities = mandiPriceRepository.findDistinctCommodities();
        return new MandiFiltersResponse(states, districts, commodities);
    }

    @Cacheable(
            cacheNames = MandiConfig.CACHE_MANDI_TRENDS,
            key = "#commodity.toLowerCase() + '|' + (#state == null ? 'ALL' : #state.toLowerCase())"
    )
    public MandiTrendsResponse getTrends(String commodity, String state) {
        if (commodity == null || commodity.isBlank()) {
            throw new BadRequestException("Commodity query parameter is required.");
        }

        List<MandiTrendProjection> projections = state != null
                ? mandiPriceRepository.findTrendByCommodityAndState(commodity, state)
                : mandiPriceRepository.findTrendByCommodity(commodity);

        List<MandiTrendPoint> points = projections.stream()
                .map(p -> new MandiTrendPoint(
                        p.getArrivalDate(),
                        p.getAvgModalPrice() != null
                                ? p.getAvgModalPrice().setScale(2, RoundingMode.HALF_UP)
                                : BigDecimal.ZERO,
                        p.getMinPrice(),
                        p.getMaxPrice(),
                        p.getMarketCount()
                ))
                .toList();

        return new MandiTrendsResponse(commodity, state, points);
    }

    private Specification<MandiPrice> buildFilterSpecification(
            String state,
            String district,
            String commodity,
            String search
    ) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (state != null) {
                predicates.add(cb.equal(cb.lower(root.get("state")), state.toLowerCase()));
            }
            if (district != null) {
                predicates.add(cb.equal(cb.lower(root.get("district")), district.toLowerCase()));
            }
            if (commodity != null) {
                predicates.add(cb.equal(cb.lower(root.get("commodity")), commodity.toLowerCase()));
            }
            if (search != null) {
                String pattern = "%" + search.toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("commodity")), pattern),
                        cb.like(cb.lower(root.get("marketName")), pattern),
                        cb.like(cb.lower(root.get("district")), pattern),
                        cb.like(cb.lower(root.get("state")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.get("variety"), "")), pattern)
                ));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }

    private MandiSummaryStats computeSummaryStats(Specification<MandiPrice> spec) {
        CriteriaBuilder cb = entityManager.getCriteriaBuilder();
        CriteriaQuery<Double> avgQuery = cb.createQuery(Double.class);
        Root<MandiPrice> root = avgQuery.from(MandiPrice.class);
        Predicate predicate = spec.toPredicate(root, avgQuery, cb);
        if (predicate != null) {
            avgQuery.where(predicate);
        }
        avgQuery.select(cb.avg(root.get("modalPrice")));

        Double rawAvg = entityManager.createQuery(avgQuery).getSingleResult();
        if (rawAvg == null) {
            return new MandiSummaryStats(BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP), null, null);
        }

        BigDecimal avgModal = BigDecimal.valueOf(rawAvg).setScale(2, RoundingMode.HALF_UP);

        MandiMarketHighlight highest = mandiPriceRepository
                .findAll(spec, PageRequest.of(0, 1, Sort.by(Sort.Direction.DESC, "modalPrice")))
                .stream()
                .findFirst()
                .map(this::toHighlight)
                .orElse(null);

        MandiMarketHighlight lowest = mandiPriceRepository
                .findAll(spec, PageRequest.of(0, 1, Sort.by(Sort.Direction.ASC, "modalPrice")))
                .stream()
                .findFirst()
                .map(this::toHighlight)
                .orElse(null);

        return new MandiSummaryStats(avgModal, highest, lowest);
    }

    private MandiMarketHighlight toHighlight(MandiPrice price) {
        return new MandiMarketHighlight(
                price.getMarketName(),
                price.getDistrict(),
                price.getState(),
                price.getCommodity(),
                price.getModalPrice()
        );
    }
}
