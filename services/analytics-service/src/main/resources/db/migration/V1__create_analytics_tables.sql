CREATE TABLE IF NOT EXISTS analytics_events (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    queue_id        UUID,
    business_id     UUID,
    user_id         UUID,
    entry_id        UUID,
    token_number    INTEGER,
    event_type      VARCHAR(30) NOT NULL,
    wait_minutes    INTEGER,
    service_minutes INTEGER,
    raw_payload     TEXT,
    occurred_at     TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ae_business_type ON analytics_events(business_id, event_type);
CREATE INDEX IF NOT EXISTS idx_ae_occurred_at   ON analytics_events(occurred_at);
CREATE INDEX IF NOT EXISTS idx_ae_queue         ON analytics_events(queue_id);
