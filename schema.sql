-- BoxRewards: Relational Database Schema (PostgreSQL / SQLite compatible)
-- Supports proof-of-purchase codes, anti-fraud rate limits, owner batching, and audit trails.

CREATE TABLE customers (
    id              SERIAL PRIMARY KEY,
    email           VARCHAR(255) UNIQUE NOT NULL,
    points_balance  INTEGER NOT NULL DEFAULT 0 CHECK (points_balance >= 0),
    tier            VARCHAR(32) NOT NULL DEFAULT 'Bronze',
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE batches (
    id              VARCHAR(32) PRIMARY KEY,
    product_name    VARCHAR(255) NOT NULL,
    points_per_box  INTEGER NOT NULL CHECK (points_per_box > 0),
    quantity        INTEGER NOT NULL CHECK (quantity > 0),
    created_by      VARCHAR(255) NOT NULL DEFAULT 'owner',
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE codes (
    code            VARCHAR(32) PRIMARY KEY,
    batch_id        VARCHAR(32) NOT NULL REFERENCES batches(id) ON DELETE CASCADE,
    points          INTEGER NOT NULL CHECK (points > 0),
    status          VARCHAR(16) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'redeemed', 'revoked')),
    redeemed_by     INTEGER REFERENCES customers(id),
    redeemed_at     TIMESTAMP,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE redemptions (
    id              SERIAL PRIMARY KEY,
    code            VARCHAR(32) UNIQUE NOT NULL REFERENCES codes(code),
    customer_id     INTEGER NOT NULL REFERENCES customers(id),
    points_awarded  INTEGER NOT NULL,
    ip_hash         VARCHAR(64),
    redeemed_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE rewards (
    id              VARCHAR(32) PRIMARY KEY,
    title           VARCHAR(255) NOT NULL,
    points_cost     INTEGER NOT NULL CHECK (points_cost > 0),
    active          BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE reward_claims (
    id              SERIAL PRIMARY KEY,
    reward_id       VARCHAR(32) NOT NULL REFERENCES rewards(id),
    customer_id     INTEGER NOT NULL REFERENCES customers(id),
    points_spent    INTEGER NOT NULL,
    claimed_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE fraud_events (
    id              SERIAL PRIMARY KEY,
    actor           VARCHAR(255) NOT NULL,
    event_type      VARCHAR(64) NOT NULL,
    code_attempted  VARCHAR(32),
    reason          TEXT,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE audit_logs (
    id              SERIAL PRIMARY KEY,
    actor           VARCHAR(255) NOT NULL,
    event_type      VARCHAR(64) NOT NULL,
    details         TEXT NOT NULL,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for fast redemption lookups and fraud window checks
CREATE INDEX idx_codes_status ON codes(status);
CREATE INDEX idx_fraud_actor_time ON fraud_events(actor, created_at);
CREATE INDEX idx_audit_time ON audit_logs(created_at DESC);
