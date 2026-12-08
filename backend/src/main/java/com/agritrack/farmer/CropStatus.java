package com.agritrack.farmer;

public enum CropStatus {
    PLANNED,
    GROWING,
    HARVESTED;

    public boolean canTransitionTo(CropStatus target) {
        if (target == null || target == this) {
            return false;
        }
        return switch (this) {
            case PLANNED -> target == GROWING || target == HARVESTED;
            case GROWING -> target == HARVESTED;
            case HARVESTED -> false;
        };
    }
}
