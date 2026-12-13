package com.agritrack.common.notification.event;

import com.agritrack.common.notification.NotificationType;
import java.util.UUID;

public record TradeNotificationEvent(
        UUID recipientUserId,
        NotificationType type,
        String title,
        String message,
        String linkPath
) {
}
