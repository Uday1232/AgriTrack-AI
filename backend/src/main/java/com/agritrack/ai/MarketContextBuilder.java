package com.agritrack.ai;

import com.agritrack.ai.dto.MarketContextSnapshot;
import com.agritrack.farmer.FarmerCrop;
import com.agritrack.mandi.MandiPriceRepository;
import com.agritrack.mandi.MandiPriceRepository.MandiTrendProjection;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import org.springframework.stereotype.Component;

/**
 * Grounds AI crop plans in historical PostgreSQL mandi prices (light RAG context).
 */
@Component
public class MarketContextBuilder {

    private final MandiPriceRepository mandiPriceRepository;

    public MarketContextBuilder(MandiPriceRepository mandiPriceRepository) {
        this.mandiPriceRepository = mandiPriceRepository;
    }

    public MarketContextSnapshot build(FarmerCrop crop) {
        String cropName = crop.getCropName();
        String state = crop.getState();

        List<MandiTrendProjection> stateTrend = mandiPriceRepository.findTrendByCommodityAndState(cropName, state);
        boolean stateMatched = !stateTrend.isEmpty();
        List<MandiTrendProjection> points = stateMatched
                ? stateTrend
                : mandiPriceRepository.findTrendByCommodity(cropName);

        if (points.isEmpty()) {
            return new MarketContextSnapshot(
                    cropName,
                    state,
                    "Baseline (no recent mandi records)",
                    0,
                    null,
                    null,
                    null,
                    null,
                    BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP),
                    PriceTrendDirection.STABLE,
                    "No recent mandi records found for " + cropName + " in " + state + " or national markets."
            );
        }

        BigDecimal modalSum = BigDecimal.ZERO;
        BigDecimal minObserved = null;
        BigDecimal maxObserved = null;

        for (MandiTrendProjection point : points) {
            BigDecimal pointAvg = point.getAvgModalPrice() != null ? point.getAvgModalPrice() : BigDecimal.ZERO;
            modalSum = modalSum.add(pointAvg);

            if (point.getMinPrice() != null && (minObserved == null || point.getMinPrice().compareTo(minObserved) < 0)) {
                minObserved = point.getMinPrice();
            }
            if (point.getMaxPrice() != null && (maxObserved == null || point.getMaxPrice().compareTo(maxObserved) > 0)) {
                maxObserved = point.getMaxPrice();
            }
        }

        BigDecimal avgModal = modalSum
                .divide(BigDecimal.valueOf(points.size()), 2, RoundingMode.HALF_UP);
        BigDecimal firstModal = points.getFirst().getAvgModalPrice();
        BigDecimal latestModal = points.getLast().getAvgModalPrice().setScale(2, RoundingMode.HALF_UP);

        BigDecimal trendPct = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        if (firstModal != null && firstModal.compareTo(BigDecimal.ZERO) > 0) {
            trendPct = latestModal.subtract(firstModal)
                    .multiply(BigDecimal.valueOf(100))
                    .divide(firstModal, 2, RoundingMode.HALF_UP);
        }

        PriceTrendDirection direction;
        if (trendPct.compareTo(BigDecimal.valueOf(2.00)) > 0) {
            direction = PriceTrendDirection.RISING;
        } else if (trendPct.compareTo(BigDecimal.valueOf(-2.00)) < 0) {
            direction = PriceTrendDirection.FALLING;
        } else {
            direction = PriceTrendDirection.STABLE;
        }

        String scopeLabel = stateMatched ? state + " APMC markets" : "All-India APMC average";
        String summaryText = String.format(
                "%s (%d-day history): avg modal ₹%s/qtl, latest ₹%s/qtl, range ₹%s–₹%s/qtl, trend %s%% (%s).",
                scopeLabel,
                points.size(),
                avgModal,
                latestModal,
                minObserved != null ? minObserved : avgModal,
                maxObserved != null ? maxObserved : avgModal,
                trendPct,
                direction.name()
        );

        return new MarketContextSnapshot(
                cropName,
                state,
                scopeLabel,
                points.size(),
                avgModal,
                minObserved != null ? minObserved.setScale(2, RoundingMode.HALF_UP) : avgModal,
                maxObserved != null ? maxObserved.setScale(2, RoundingMode.HALF_UP) : avgModal,
                latestModal,
                trendPct,
                direction,
                summaryText
        );
    }
}
