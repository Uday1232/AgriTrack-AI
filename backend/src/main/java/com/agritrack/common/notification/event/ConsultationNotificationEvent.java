package com.agritrack.common.notification.event;

import java.util.UUID;

public record ConsultationNotificationEvent(
        UUID recipientUserId,
        String title,
        String message,
        String linkPath
) {
}
