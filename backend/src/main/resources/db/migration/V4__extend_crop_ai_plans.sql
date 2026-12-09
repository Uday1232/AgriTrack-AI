-- Phase 4: Extend crop_ai_plans with typed forecast, revenue/profit, schedule, and alert columns

ALTER TABLE crop_ai_plans
    ADD COLUMN generation_source VARCHAR(20) NOT NULL DEFAULT 'FALLBACK'
        CHECK (generation_source IN ('GEMINI', 'FALLBACK')),
    ADD COLUMN predicted_min_price NUMERIC(10, 2),
    ADD COLUMN predicted_max_price NUMERIC(10, 2),
    ADD COLUMN predicted_modal_price NUMERIC(10, 2),
    ADD COLUMN price_trend_direction VARCHAR(15)
        CHECK (price_trend_direction IN ('RISING', 'STABLE', 'FALLING')),
    ADD COLUMN best_selling_window VARCHAR(200),
    ADD COLUMN estimated_revenue NUMERIC(12, 2),
    ADD COLUMN estimated_net_profit NUMERIC(12, 2),
    ADD COLUMN advisory_summary TEXT,
    ADD COLUMN schedule_json TEXT,
    ADD COLUMN risk_alerts_json TEXT;

CREATE INDEX idx_crop_ai_plans_crop_created
    ON crop_ai_plans (crop_id, created_at DESC);
