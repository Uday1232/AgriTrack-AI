package com.agritrack.expert;

public enum ConsultationStatus {
    REQUESTED,
    APPROVED,
    COMPLETED,
    REJECTED,
    CANCELLED;

    public boolean canCancel() {
        return this == REQUESTED || this == APPROVED;
    }
}
