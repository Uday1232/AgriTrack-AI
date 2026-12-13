package com.agritrack.common.notification.dto;

import com.agritrack.common.notification.Notification;
import com.agritrack.common.notification.NotificationType;
import java.time.Instant;
import java.util.UUID;

public record NotificationItemResponse(
        UUID id,
        String title,
        String message,
        NotificationType notificationType,
        String linkPath,
        boolean read,
        Instant createdAt
) {
    public static NotificationItemResponse from(Notification entity) {
        return new NotificationItemResponse(
                entity.getId(),
                entity.getTitle(),
                entity.getMessage(),
                entity.getNotificationType(),
                entity.getLinkPath(),
                entity.isRead(),
                entity.getCreatedAt()
        );
    }
}
