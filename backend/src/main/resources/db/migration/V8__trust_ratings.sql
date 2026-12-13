-- Phase 8A: Trust Scores & Post-Action Ratings (Append-Only Migration)

CREATE TABLE reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reviewer_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reviewee_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    consultation_id UUID REFERENCES consultations(id) ON DELETE CASCADE,
    trade_request_id UUID REFERENCES trade_requests(id) ON DELETE CASCADE,
    rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment VARCHAR(500),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_reviews_single_target CHECK (
        (consultation_id IS NOT NULL AND trade_request_id IS NULL)
        OR (consultation_id IS NULL AND trade_request_id IS NOT NULL)
    ),
    CONSTRAINT chk_reviews_distinct_parties CHECK (reviewer_id <> reviewee_id)
);

CREATE UNIQUE INDEX uq_reviews_reviewer_consultation
    ON reviews (reviewer_id, consultation_id)
    WHERE consultation_id IS NOT NULL;

CREATE UNIQUE INDEX uq_reviews_reviewer_trade
    ON reviews (reviewer_id, trade_request_id)
    WHERE trade_request_id IS NOT NULL;

CREATE INDEX idx_reviews_reviewee_created_at
    ON reviews (reviewee_id, created_at DESC);
