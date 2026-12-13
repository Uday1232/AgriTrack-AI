package com.agritrack.common.notification;

import com.agritrack.common.notification.event.ConsultationNotificationEvent;
import com.agritrack.common.notification.event.TradeNotificationEvent;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * Persists trade and consultation notifications after the originating transaction commits.
 */
@Component
public class DomainNotificationListener {

    private static final Logger log = LoggerFactory.getLogger(DomainNotificationListener.class);

    private final NotificationService notificationService;

    public DomainNotificationListener(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void onTradeEvent(TradeNotificationEvent event) {
        try {
            notificationService.createNotification(
                    event.recipientUserId(),
                    event.type(),
                    event.title(),
                    event.message(),
                    event.linkPath()
            );
        } catch (Exception ex) {
            log.warn("Failed to persist trade notification for user {}: {}",
                    event.recipientUserId(), ex.getMessage());
        }
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void onConsultationEvent(ConsultationNotificationEvent event) {
        try {
            notificationService.createNotification(
                    event.recipientUserId(),
                    NotificationType.CONSULTATION_UPDATE,
                    event.title(),
                    event.message(),
                    event.linkPath()
            );
        } catch (Exception ex) {
            log.warn("Failed to persist consultation notification for user {}: {}",
                    event.recipientUserId(), ex.getMessage());
        }
    }
}
