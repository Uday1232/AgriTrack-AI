-- AgriTrack AI V1 Schema
-- All 7 core domain tables for Phases 1-6

CREATE TABLE users (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name          VARCHAR(120) NOT NULL,
    email              VARCHAR(180) NOT NULL UNIQUE,
    password_hash      VARCHAR(255) NOT NULL,
    phone              VARCHAR(20),
    role               VARCHAR(20)  NOT NULL CHECK (role IN ('FARMER', 'EXPERT', 'BUYER')),
    state              VARCHAR(80),
    district           VARCHAR(80),
    preferred_language VARCHAR(5)   NOT NULL DEFAULT 'EN' CHECK (preferred_language IN ('EN', 'MR')),
    created_at         TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at         TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_role_location ON users (role, state, district);

CREATE TABLE expert_profiles (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id           UUID           NOT NULL UNIQUE REFERENCES users (id) ON DELETE CASCADE,
    specialization    VARCHAR(150)   NOT NULL,
    qualification     VARCHAR(150)   NOT NULL,
    experience_years  INTEGER        NOT NULL DEFAULT 0 CHECK (experience_years >= 0),
    languages_spoken  VARCHAR(120)   NOT NULL DEFAULT 'English, Marathi',
    bio               TEXT,
    verified          BOOLEAN        NOT NULL DEFAULT FALSE,
    consultation_fee  NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (consultation_fee >= 0),
    created_at        TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

CREATE TABLE farmer_crops (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    farmer_id               UUID           NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    crop_name               VARCHAR(100)   NOT NULL,
    variety                 VARCHAR(100),
    area_acres              NUMERIC(8, 2)  NOT NULL CHECK (area_acres > 0),
    soil_type               VARCHAR(80),
    irrigation_type         VARCHAR(80),
    state                   VARCHAR(80)    NOT NULL,
    district                VARCHAR(80)    NOT NULL,
    sowing_date             DATE,
    expected_harvest_date   DATE,
    actual_harvest_date     DATE,
    status                  VARCHAR(20)    NOT NULL DEFAULT 'PLANNED'
                            CHECK (status IN ('PLANNED', 'GROWING', 'HARVESTED')),
    expected_yield_quintals NUMERIC(10, 2) CHECK (expected_yield_quintals IS NULL OR expected_yield_quintals >= 0),
    actual_yield_quintals   NUMERIC(10, 2) CHECK (actual_yield_quintals IS NULL OR actual_yield_quintals >= 0),
    input_cost_inr          NUMERIC(12, 2) CHECK (input_cost_inr IS NULL OR input_cost_inr >= 0),
    revenue_inr             NUMERIC(12, 2) CHECK (revenue_inr IS NULL OR revenue_inr >= 0),
    photo_url               VARCHAR(500),
    notes                   TEXT,
    created_at              TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_farmer_crops_farmer_status ON farmer_crops (farmer_id, status);
CREATE INDEX idx_farmer_crops_discovery ON farmer_crops (state, district, crop_name, status);

CREATE TABLE crop_ai_plans (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    crop_id               UUID        NOT NULL REFERENCES farmer_crops (id) ON DELETE CASCADE,
    farmer_id             UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    language              VARCHAR(5)  NOT NULL CHECK (language IN ('EN', 'MR')),
    model_name            VARCHAR(80) NOT NULL,
    plan_json             JSONB       NOT NULL,
    price_forecast_json   JSONB       NOT NULL,
    mandi_context_summary TEXT,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_crop_ai_plans_crop_lang ON crop_ai_plans (crop_id, language, created_at DESC);

CREATE TABLE mandi_prices (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    state        VARCHAR(80)    NOT NULL,
    district     VARCHAR(80)    NOT NULL,
    market_name  VARCHAR(150)   NOT NULL,
    commodity    VARCHAR(100)   NOT NULL,
    variety      VARCHAR(100),
    grade        VARCHAR(50),
    min_price    NUMERIC(10, 2) NOT NULL CHECK (min_price >= 0),
    max_price    NUMERIC(10, 2) NOT NULL CHECK (max_price >= 0),
    modal_price  NUMERIC(10, 2) NOT NULL CHECK (modal_price >= 0),
    arrival_date DATE           NOT NULL,
    source       VARCHAR(20)    NOT NULL DEFAULT 'DATA_GOV_IN'
                 CHECK (source IN ('DATA_GOV_IN', 'SEED')),
    fetched_at   TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_mandi_prices_lookup ON mandi_prices (state, district, commodity, arrival_date DESC);

CREATE TABLE consultations (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    farmer_id     UUID         NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    expert_id     UUID         NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    crop_id       UUID REFERENCES farmer_crops (id) ON DELETE SET NULL,
    topic         VARCHAR(150) NOT NULL,
    question      TEXT         NOT NULL,
    photo_url     VARCHAR(500),
    status        VARCHAR(20)  NOT NULL DEFAULT 'REQUESTED'
                  CHECK (status IN ('REQUESTED', 'SCHEDULED', 'COMPLETED', 'CANCELLED')),
    scheduled_at  TIMESTAMPTZ,
    video_room_id VARCHAR(120) UNIQUE,
    advice_notes  TEXT,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_consultations_distinct_parties CHECK (farmer_id <> expert_id)
);

CREATE INDEX idx_consultations_farmer_status ON consultations (farmer_id, status);
CREATE INDEX idx_consultations_expert_status ON consultations (expert_id, status);

CREATE TABLE trade_requests (
    id                        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    buyer_id                  UUID           NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    farmer_id                 UUID           NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    crop_id                   UUID REFERENCES farmer_crops (id) ON DELETE SET NULL,
    request_type              VARCHAR(25)    NOT NULL
                              CHECK (request_type IN ('READY_STOCK', 'PRODUCTION_DEMAND')),
    crop_name                 VARCHAR(100)   NOT NULL,
    quantity_quintals         NUMERIC(10, 2) NOT NULL CHECK (quantity_quintals > 0),
    offered_price_per_quintal NUMERIC(10, 2) NOT NULL CHECK (offered_price_per_quintal > 0),
    target_delivery_date      DATE,
    message                   TEXT,
    farmer_reply              TEXT,
    status                    VARCHAR(20)    NOT NULL DEFAULT 'PENDING'
                              CHECK (status IN ('PENDING', 'ACCEPTED', 'REJECTED', 'NEGOTIATING', 'CANCELLED')),
    created_at                TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    updated_at                TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_trade_requests_distinct_parties CHECK (buyer_id <> farmer_id)
);

CREATE INDEX idx_trade_requests_buyer_status ON trade_requests (buyer_id, status);
CREATE INDEX idx_trade_requests_farmer_status ON trade_requests (farmer_id, status);
