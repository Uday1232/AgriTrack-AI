package com.agritrack.mandi;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Seeds realistic All-India historical and current mandi prices on an empty database.
 */
@Component
@Order(10)
public class MandiSeedInitializer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(MandiSeedInitializer.class);
    private static final int SEED_DAYS = 12;

    private final MandiPriceRepository mandiPriceRepository;

    public MandiSeedInitializer(MandiPriceRepository mandiPriceRepository) {
        this.mandiPriceRepository = mandiPriceRepository;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (mandiPriceRepository.count() > 0) {
            return;
        }

        LocalDate today = LocalDate.now();
        Instant now = Instant.now();
        List<MandiPrice> batch = new ArrayList<>();

        List<SeedTemplate> templates = List.of(
                // Maharashtra hubs
                new SeedTemplate("Maharashtra", "Nashik", "Lasalgaon APMC", "Onion", "Red", "FAQ", 2150, 20),
                new SeedTemplate("Maharashtra", "Nashik", "Pimpalgaon APMC", "Onion", "Pole", "FAQ", 2240, 22),
                new SeedTemplate("Maharashtra", "Pune", "Pune APMC", "Tomato", "Hybrid", "Grade A", 1680, 18),
                new SeedTemplate("Maharashtra", "Pune", "Pune APMC", "Onion", "Garva", "FAQ", 2090, 15),
                new SeedTemplate("Maharashtra", "Ahmednagar", "Shrirampur APMC", "Soybean", "Yellow", "FAQ", 4580, 15),
                new SeedTemplate("Maharashtra", "Ahmednagar", "Shrirampur APMC", "Pomegranate", "Bhagwa", "Grade A", 9200, 45),
                new SeedTemplate("Maharashtra", "Nashik", "Nashik APMC", "Grapes", "Thompson Seedless", "Export", 6400, 35),
                new SeedTemplate("Maharashtra", "Nagpur", "Nagpur Kalamna APMC", "Cotton", "H-4", "Medium Staple", 7150, 25),
                new SeedTemplate("Maharashtra", "Nagpur", "Nagpur Kalamna APMC", "Soybean", "Yellow", "FAQ", 4640, 18),

                // Other major agricultural states
                new SeedTemplate("Madhya Pradesh", "Indore", "Indore Mandi", "Soybean", "JS-335", "FAQ", 4710, 16),
                new SeedTemplate("Madhya Pradesh", "Indore", "Indore Mandi", "Wheat", "Lokwan", "FAQ", 2680, 10),
                new SeedTemplate("Punjab", "Ludhiana", "Ludhiana Grain Market", "Wheat", "HD-2967", "FAQ", 2425, 8),
                new SeedTemplate("Punjab", "Ludhiana", "Ludhiana Grain Market", "Paddy", "Basmati 1121", "Grade A", 3850, 20),
                new SeedTemplate("Karnataka", "Hubballi", "Hubballi APMC", "Cotton", "DCH-32", "Long Staple", 7420, 25),
                new SeedTemplate("Karnataka", "Kolar", "Kolar APMC", "Tomato", "Desi", "Grade A", 1590, 20),
                new SeedTemplate("Gujarat", "Rajkot", "Rajkot APMC", "Cotton", "Shankar-6", "FAQ", 7290, 22),
                new SeedTemplate("Gujarat", "Gondal", "Gondal APMC", "Onion", "Red", "FAQ", 1980, 16),
                new SeedTemplate("Uttar Pradesh", "Agra", "Agra Mandi", "Wheat", "Dara", "FAQ", 2510, 10),
                new SeedTemplate("Uttar Pradesh", "Agra", "Agra Mandi", "Paddy", "Common", "FAQ", 2320, 12)
        );

        for (int dayOffset = SEED_DAYS - 1; dayOffset >= 0; dayOffset--) {
            LocalDate arrivalDate = today.minusDays(dayOffset);
            // Gentle wave + mild upward drift toward today for realistic trend lines
            int trendStep = (SEED_DAYS - 1 - dayOffset);

            for (int idx = 0; idx < templates.size(); idx++) {
                SeedTemplate tpl = templates.get(idx);
                int wave = ((trendStep + idx) % 4 - 1) * tpl.dailyStep();
                BigDecimal modal = BigDecimal.valueOf(tpl.baseModal() + (long) trendStep * (tpl.dailyStep() / 2L) + wave)
                        .setScale(2, RoundingMode.HALF_UP);
                BigDecimal spread = modal.multiply(BigDecimal.valueOf(0.12)).setScale(2, RoundingMode.HALF_UP);
                BigDecimal min = modal.subtract(spread).max(BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);
                BigDecimal max = modal.add(spread).setScale(2, RoundingMode.HALF_UP);

                MandiPrice price = new MandiPrice();
                price.setState(tpl.state());
                price.setDistrict(tpl.district());
                price.setMarketName(tpl.marketName());
                price.setCommodity(tpl.commodity());
                price.setVariety(tpl.variety());
                price.setGrade(tpl.grade());
                price.setMinPrice(min);
                price.setModalPrice(modal);
                price.setMaxPrice(max);
                price.setArrivalDate(arrivalDate);
                price.setSource(MandiSource.SEED);
                price.setFetchedAt(now);
                batch.add(price);
            }
        }

        mandiPriceRepository.saveAll(batch);
        log.info("Seeded {} All-India mandi price records across {} days.", batch.size(), SEED_DAYS);
    }

    private record SeedTemplate(
            String state,
            String district,
            String marketName,
            String commodity,
            String variety,
            String grade,
            long baseModal,
            int dailyStep
    ) {
    }
}
