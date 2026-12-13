package com.agritrack.common.notification.dto;

import java.util.List;

public record NotificationsInboxResponse(
        List<NotificationItemResponse> notifications,
        long unreadCount
) {
}
