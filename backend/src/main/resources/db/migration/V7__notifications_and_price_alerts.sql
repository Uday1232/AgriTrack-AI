-- Phase 7: Event-driven notifications inbox and farmer mandi price alerts

CREATE TABLE notifications (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id           UUID         NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    title             VARCHAR(180) NOT NULL,
    message           TEXT         NOT NULL,
    notification_type VARCHAR(30)  NOT NULL
                      CHECK (notification_type IN ('PRICE_ALERT', 'TRADE_OFFER', 'TRADE_UPDATE', 'CONSULTATION_UPDATE')),
    link_path         VARCHAR(255) NOT NULL,
    is_read           BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notifications_user_read_created
    ON notifications (user_id, is_read, created_at DESC);

CREATE TABLE price_alerts (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    farmer_id          UUID           NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    commodity          VARCHAR(100)   NOT NULL,
    state              VARCHAR(80),
    district           VARCHAR(80),
    target_modal_price NUMERIC(12, 2) NOT NULL CHECK (target_modal_price > 0),
    is_active          BOOLEAN        NOT NULL DEFAULT TRUE,
    last_triggered_at  TIMESTAMPTZ,
    created_at         TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_price_alerts_active_commodity
    ON price_alerts (is_active, LOWER(commodity));

CREATE INDEX idx_price_alerts_farmer_created
    ON price_alerts (farmer_id, created_at DESC);
