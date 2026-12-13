package com.agritrack.common.notification;

import com.agritrack.auth.AuthenticatedUser;
import com.agritrack.common.notification.dto.NotificationItemResponse;
import com.agritrack.common.notification.dto.NotificationsInboxResponse;
import java.util.UUID;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Authenticated user inbox endpoints for reading and acknowledging notifications.
 */
@RestController
@RequestMapping("/api/v1/notifications")
@PreAuthorize("hasAnyRole('FARMER', 'EXPERT', 'BUYER')")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping
    public NotificationsInboxResponse getInbox(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam(defaultValue = "false") boolean unreadOnly
    ) {
        return notificationService.getInbox(user.getId(), unreadOnly);
    }

    @PatchMapping("/{id}/read")
    public NotificationItemResponse markRead(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID id
    ) {
        return notificationService.markRead(user.getId(), id);
    }

    @PatchMapping("/read-all")
    public NotificationsInboxResponse markAllRead(@AuthenticationPrincipal AuthenticatedUser user) {
        return notificationService.markAllRead(user.getId());
    }
}
