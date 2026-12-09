-- Phase 5: Extend expert_profiles and consultations for availability, workflow statuses, and advice notes

ALTER TABLE expert_profiles
    ADD COLUMN available_slots_json TEXT,
    ADD COLUMN is_accepting_requests BOOLEAN NOT NULL DEFAULT TRUE;

CREATE INDEX idx_expert_profiles_accepting_spec
    ON expert_profiles (is_accepting_requests, LOWER(specialization));

ALTER TABLE consultations
    DROP CONSTRAINT IF EXISTS consultations_status_check;

ALTER TABLE consultations
    ADD COLUMN preferred_time TIMESTAMPTZ,
    ADD COLUMN recommended_actions TEXT;

ALTER TABLE consultations
    ADD CONSTRAINT consultations_status_check
        CHECK (status IN ('REQUESTED', 'APPROVED', 'COMPLETED', 'REJECTED', 'CANCELLED'));

CREATE INDEX idx_consultations_farmer_created
    ON consultations (farmer_id, created_at DESC);

CREATE INDEX idx_consultations_expert_created
    ON consultations (expert_id, created_at DESC);
