package com.agritrack.mandi;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface MandiPriceRepository extends JpaRepository<MandiPrice, UUID>, JpaSpecificationExecutor<MandiPrice> {

    interface MandiTrendProjection {
        LocalDate getArrivalDate();
        BigDecimal getAvgModalPrice();
        BigDecimal getMinPrice();
        BigDecimal getMaxPrice();
        long getMarketCount();
    }

    @Modifying
    @Query(value = """
            INSERT INTO mandi_prices (
                id, state, district, market_name, commodity, variety, grade,
                min_price, max_price, modal_price, arrival_date, source, fetched_at
            ) VALUES (
                :id, :state, :district, :marketName, :commodity, :variety, :grade,
                :minPrice, :maxPrice, :modalPrice, :arrivalDate, :source, :fetchedAt
            )
            ON CONFLICT (
                LOWER(state),
                LOWER(district),
                LOWER(market_name),
                LOWER(commodity),
                COALESCE(LOWER(variety), ''),
                arrival_date
            )
            DO UPDATE SET
                grade = EXCLUDED.grade,
                min_price = EXCLUDED.min_price,
                max_price = EXCLUDED.max_price,
                modal_price = EXCLUDED.modal_price,
                source = EXCLUDED.source,
                fetched_at = EXCLUDED.fetched_at
            """, nativeQuery = true)
    void upsertPrice(
            @Param("id") UUID id,
            @Param("state") String state,
            @Param("district") String district,
            @Param("marketName") String marketName,
            @Param("commodity") String commodity,
            @Param("variety") String variety,
            @Param("grade") String grade,
            @Param("minPrice") BigDecimal minPrice,
            @Param("maxPrice") BigDecimal maxPrice,
            @Param("modalPrice") BigDecimal modalPrice,
            @Param("arrivalDate") LocalDate arrivalDate,
            @Param("source") String source,
            @Param("fetchedAt") Instant fetchedAt
    );

    @Query("SELECT DISTINCT m.state FROM MandiPrice m ORDER BY m.state ASC")
    List<String> findDistinctStates();

    @Query("SELECT DISTINCT m.district FROM MandiPrice m ORDER BY m.district ASC")
    List<String> findDistinctDistricts();

    @Query("SELECT DISTINCT m.district FROM MandiPrice m WHERE LOWER(m.state) = LOWER(:state) ORDER BY m.district ASC")
    List<String> findDistinctDistrictsByState(@Param("state") String state);

    @Query("SELECT DISTINCT m.commodity FROM MandiPrice m ORDER BY m.commodity ASC")
    List<String> findDistinctCommodities();

    @Query("""
            SELECT m.arrivalDate AS arrivalDate,
                   AVG(m.modalPrice) AS avgModalPrice,
                   MIN(m.minPrice) AS minPrice,
                   MAX(m.maxPrice) AS maxPrice,
                   COUNT(m.id) AS marketCount
            FROM MandiPrice m
            WHERE LOWER(m.commodity) = LOWER(:commodity)
            GROUP BY m.arrivalDate
            ORDER BY m.arrivalDate ASC
            """)
    List<MandiTrendProjection> findTrendByCommodity(@Param("commodity") String commodity);

    @Query("""
            SELECT m.arrivalDate AS arrivalDate,
                   AVG(m.modalPrice) AS avgModalPrice,
                   MIN(m.minPrice) AS minPrice,
                   MAX(m.maxPrice) AS maxPrice,
                   COUNT(m.id) AS marketCount
            FROM MandiPrice m
            WHERE LOWER(m.commodity) = LOWER(:commodity)
              AND LOWER(m.state) = LOWER(:state)
            GROUP BY m.arrivalDate
            ORDER BY m.arrivalDate ASC
            """)
    List<MandiTrendProjection> findTrendByCommodityAndState(
            @Param("commodity") String commodity,
            @Param("state") String state
    );

    Optional<MandiPrice> findTopByOrderByFetchedAtDesc();

    boolean existsBySource(MandiSource source);
}
