package com.agritrack.marketplace.dto;

import jakarta.validation.constraints.NotNull;

public record BuyerCounterActionPayload(
        @NotNull(message = "Action is required")
        BuyerAction action
) {
    public enum BuyerAction {
        ACCEPT_COUNTER,
        CANCEL
    }
}
