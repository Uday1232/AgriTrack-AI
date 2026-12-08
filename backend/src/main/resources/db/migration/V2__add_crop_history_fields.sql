-- Phase 2: Add estimated_cost and newest-first index to farmer_crops

ALTER TABLE farmer_crops
    ADD COLUMN estimated_cost NUMERIC(12, 2) CHECK (estimated_cost IS NULL OR estimated_cost >= 0);

CREATE INDEX idx_farmer_crops_farmer_created
    ON farmer_crops (farmer_id, created_at DESC);
