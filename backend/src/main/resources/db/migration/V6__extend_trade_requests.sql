-- Phase 6: Extend trade_requests with variety, counter/agreed negotiation prices, and created_at indexes

ALTER TABLE trade_requests
    ADD COLUMN variety VARCHAR(100),
    ADD COLUMN counter_price_per_quintal NUMERIC(10, 2)
        CHECK (counter_price_per_quintal IS NULL OR counter_price_per_quintal > 0),
    ADD COLUMN agreed_price_per_quintal NUMERIC(10, 2)
        CHECK (agreed_price_per_quintal IS NULL OR agreed_price_per_quintal > 0);

CREATE INDEX idx_trade_requests_buyer_created
    ON trade_requests (buyer_id, created_at DESC);

CREATE INDEX idx_trade_requests_farmer_created
    ON trade_requests (farmer_id, created_at DESC);
