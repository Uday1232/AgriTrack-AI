package com.agritrack.mandi;

import com.agritrack.common.notification.event.MandiSyncCompletedEvent;
import com.agritrack.mandi.AgmarknetClient.AgmarknetRecord;
import com.agritrack.mandi.dto.MandiSyncResponse;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicReference;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Coordinates scheduled and on-demand mandi syncs with cooldown protection and cache eviction.
 */
@Service
public class MandiSyncService {

    private static final Logger log = LoggerFactory.getLogger(MandiSyncService.class);

    private final AgmarknetClient agmarknetClient;
    private final MandiPriceRepository mandiPriceRepository;
    private final CacheManager cacheManager;
    private final TransactionTemplate transactionTemplate;
    private final ApplicationEventPublisher eventPublisher;
    private final long cooldownSeconds;
    private final AtomicReference<Instant> lastSyncAttempt = new AtomicReference<>();

    public MandiSyncService(
            AgmarknetClient agmarknetClient,
            MandiPriceRepository mandiPriceRepository,
            CacheManager cacheManager,
            TransactionTemplate transactionTemplate,
            ApplicationEventPublisher eventPublisher,
            @Value("${app.mandi.sync.cooldown-seconds:60}") long cooldownSeconds
    ) {
        this.agmarknetClient = agmarknetClient;
        this.mandiPriceRepository = mandiPriceRepository;
        this.cacheManager = cacheManager;
        this.transactionTemplate = transactionTemplate;
        this.eventPublisher = eventPublisher;
        this.cooldownSeconds = cooldownSeconds;
    }

    @Scheduled(cron = "${app.mandi.sync.cron:0 */30 * * * *}")
    public void scheduledSync() {
        syncPrices(null, null, false);
    }

    public MandiSyncResponse triggerManualSync(String state, String commodity) {
        return syncPrices(state, commodity, true);
    }

    public MandiSyncResponse syncPrices(String state, String commodity, boolean enforceCooldown) {
        Instant now = Instant.now();
        Instant previousAttempt = lastSyncAttempt.get();

        if (enforceCooldown && cooldownSeconds > 0 && previousAttempt != null
                && Duration.between(previousAttempt, now).getSeconds() < cooldownSeconds) {
            return new MandiSyncResponse(
                    "COOLDOWN_ACTIVE",
                    0,
                    0,
                    resolveCurrentDataSource(),
                    resolveLastSyncedAt(),
                    "Sync cooldown active; serving cached/database mandi prices."
            );
        }

        if (!agmarknetClient.hasApiKey()) {
            log.warn("DATA_GOV_API_KEY is not configured; skipping live mandi sync and serving cached/seed prices.");
            return new MandiSyncResponse(
                    "FALLBACK_NO_API_KEY",
                    0,
                    0,
                    resolveCurrentDataSource(),
                    resolveLastSyncedAt(),
                    "API key is not configured; serving cached/database mandi prices."
            );
        }

        lastSyncAttempt.set(now);

        try {
            List<AgmarknetRecord> records = agmarknetClient.fetchLivePrices(state, commodity, null);
            if (records.isEmpty()) {
                log.warn("Agmarknet returned 0 valid records; retaining existing database/cached mandi prices.");
                return new MandiSyncResponse(
                        "NO_NEW_RECORDS",
                        0,
                        0,
                        resolveCurrentDataSource(),
                        resolveLastSyncedAt(),
                        "No new valid mandi records returned; existing prices retained."
                );
            }

            transactionTemplate.executeWithoutResult(status -> {
                for (AgmarknetRecord record : records) {
                    mandiPriceRepository.upsertPrice(
                            UUID.randomUUID(),
                            record.state(),
                            record.district(),
                            record.marketName(),
                            record.commodity(),
                            record.variety(),
                            record.grade(),
                            record.minPrice(),
                            record.maxPrice(),
                            record.modalPrice(),
                            record.arrivalDate(),
                            MandiSource.DATA_GOV_IN.name(),
                            now
                    );
                }
                eventPublisher.publishEvent(new MandiSyncCompletedEvent(List.copyOf(records), now));
            });

            evictAllMandiCaches();

            return new MandiSyncResponse(
                    "SYNCED",
                    records.size(),
                    records.size(),
                    "LIVE",
                    now,
                    "Successfully synced live mandi prices."
            );
        } catch (Exception ex) {
            log.warn("Agmarknet sync failed ({}); falling back to cached/database mandi prices.", ex.getMessage());
            return new MandiSyncResponse(
                    "FALLBACK_API_ERROR",
                    0,
                    0,
                    resolveCurrentDataSource(),
                    resolveLastSyncedAt(),
                    "External mandi API unavailable; serving cached/database prices."
            );
        }
    }

    public void evictAllMandiCaches() {
        clearCache(MandiConfig.CACHE_MANDI_PRICES);
        clearCache(MandiConfig.CACHE_MANDI_FILTERS);
        clearCache(MandiConfig.CACHE_MANDI_TRENDS);
    }

    private void clearCache(String cacheName) {
        Cache cache = cacheManager.getCache(cacheName);
        if (cache != null) {
            cache.clear();
        }
    }

    private String resolveCurrentDataSource() {
        return mandiPriceRepository.existsBySource(MandiSource.DATA_GOV_IN) ? "LIVE" : "SEED";
    }

    private Instant resolveLastSyncedAt() {
        return mandiPriceRepository.findTopByOrderByFetchedAtDesc()
                .map(MandiPrice::getFetchedAt)
                .orElse(null);
    }
}
