package com.agritrack.common.notification;

import com.agritrack.common.exception.ResourceNotFoundException;
import com.agritrack.common.notification.dto.NotificationItemResponse;
import com.agritrack.common.notification.dto.NotificationsInboxResponse;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Persists and serves user-scoped notifications with strict ownership checks.
 */
@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;

    public NotificationService(NotificationRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    @Transactional(readOnly = true)
    public NotificationsInboxResponse getInbox(UUID userId, boolean unreadOnly) {
        List<Notification> rows = unreadOnly
                ? notificationRepository.findTop30ByUserIdAndReadFalseOrderByCreatedAtDesc(userId)
                : notificationRepository.findTop30ByUserIdOrderByCreatedAtDesc(userId);
        long unreadCount = notificationRepository.countByUserIdAndReadFalse(userId);

        List<NotificationItemResponse> items = rows.stream()
                .map(NotificationItemResponse::from)
                .toList();
        return new NotificationsInboxResponse(items, unreadCount);
    }

    @Transactional
    public NotificationItemResponse markRead(UUID userId, UUID notificationId) {
        Notification notification = notificationRepository.findByIdAndUserId(notificationId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found."));
        if (!notification.isRead()) {
            notification.setRead(true);
            notification = notificationRepository.save(notification);
        }
        return NotificationItemResponse.from(notification);
    }

    @Transactional
    public NotificationsInboxResponse markAllRead(UUID userId) {
        notificationRepository.markAllReadByUserId(userId);
        return getInbox(userId, false);
    }

    public void createNotification(
            UUID userId,
            NotificationType type,
            String title,
            String message,
            String linkPath
    ) {
        Notification notification = new Notification();
        notification.setUserId(userId);
        notification.setNotificationType(type);
        notification.setTitle(truncate(title, 180));
        notification.setMessage(message);
        notification.setLinkPath(truncate(linkPath, 255));
        notification.setRead(false);
        notificationRepository.save(notification);
    }

    private String truncate(String value, int maxLen) {
        if (value == null || value.length() <= maxLen) {
            return value;
        }
        return value.substring(0, maxLen);
    }
}
