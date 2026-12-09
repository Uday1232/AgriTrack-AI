-- Phase 3: Support idempotent scheduled upserts and fast commodity trend queries on mandi_prices

CREATE UNIQUE INDEX uq_mandi_prices_natural_key
    ON mandi_prices (
        LOWER(state),
        LOWER(district),
        LOWER(market_name),
        LOWER(commodity),
        COALESCE(LOWER(variety), ''),
        arrival_date
    );

CREATE INDEX idx_mandi_prices_commodity_date
    ON mandi_prices (LOWER(commodity), arrival_date DESC);
