package com.agritrack.mandi;

import com.agritrack.common.notification.NotificationService;
import com.agritrack.common.notification.NotificationType;
import com.agritrack.common.notification.event.MandiSyncCompletedEvent;
import com.agritrack.mandi.AgmarknetClient.AgmarknetRecord;
import java.time.Duration;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * Evaluates active farmer mandi price alerts after live sync commits, with a 24h per-alert cooldown.
 */
@Component
public class PriceAlertEvaluatorListener {

    private static final Logger log = LoggerFactory.getLogger(PriceAlertEvaluatorListener.class);
    private static final Duration ALERT_COOLDOWN = Duration.ofHours(24);

    private final PriceAlertRepository priceAlertRepository;
    private final NotificationService notificationService;

    public PriceAlertEvaluatorListener(
            PriceAlertRepository priceAlertRepository,
            NotificationService notificationService
    ) {
        this.priceAlertRepository = priceAlertRepository;
        this.notificationService = notificationService;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void onMandiSyncCompleted(MandiSyncCompletedEvent event) {
        if (event.syncedRecords() == null || event.syncedRecords().isEmpty()) {
            return;
        }

        try {
            List<PriceAlert> activeAlerts = priceAlertRepository.findAllByActiveTrue();
            if (activeAlerts.isEmpty()) {
                return;
            }

            Instant now = event.syncedAt() != null ? event.syncedAt() : Instant.now();
            Instant cooldownCutoff = now.minus(ALERT_COOLDOWN);

            for (PriceAlert alert : activeAlerts) {
                if (alert.getLastTriggeredAt() != null
                        && alert.getLastTriggeredAt().isAfter(cooldownCutoff)) {
                    continue;
                }

                AgmarknetRecord bestMatch = event.syncedRecords().stream()
                        .filter(r -> matchesAlert(r, alert))
                        .max(Comparator.comparing(AgmarknetRecord::modalPrice))
                        .orElse(null);

                if (bestMatch != null) {
                    String title = bestMatch.commodity() + " crossed ₹"
                            + alert.getTargetModalPrice().toPlainString() + "/qtl";
                    String message = String.format(
                            "%s reached ₹%s/qtl at %s (%s, %s), above your target of ₹%s/qtl.",
                            bestMatch.commodity(),
                            bestMatch.modalPrice().toPlainString(),
                            bestMatch.marketName(),
                            bestMatch.district(),
                            bestMatch.state(),
                            alert.getTargetModalPrice().toPlainString()
                    );

                    notificationService.createNotification(
                            alert.getFarmerId(),
                            NotificationType.PRICE_ALERT,
                            title,
                            message,
                            "/mandi"
                    );
                    alert.setLastTriggeredAt(now);
                    priceAlertRepository.save(alert);
                }
            }
        } catch (Exception ex) {
            log.warn("Failed to evaluate mandi price alerts after sync: {}", ex.getMessage());
        }
    }

    private boolean matchesAlert(AgmarknetRecord record, PriceAlert alert) {
        if (!record.commodity().equalsIgnoreCase(alert.getCommodity())) {
            return false;
        }
        if (alert.getState() != null && !record.state().equalsIgnoreCase(alert.getState())) {
            return false;
        }
        if (alert.getDistrict() != null && !record.district().equalsIgnoreCase(alert.getDistrict())) {
            return false;
        }
        return record.modalPrice().compareTo(alert.getTargetModalPrice()) >= 0;
    }
}
