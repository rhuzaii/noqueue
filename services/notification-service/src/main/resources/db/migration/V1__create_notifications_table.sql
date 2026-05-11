CREATE TABLE IF NOT EXISTS notifications (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    channel       VARCHAR(20) NOT NULL,
    recipient     VARCHAR(255) NOT NULL,
    subject       VARCHAR(500),
    body          TEXT,
    type          VARCHAR(50),
    status        VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    error_message TEXT,
    retry_count   INTEGER NOT NULL DEFAULT 0,
    sent_at       TIMESTAMP WITH TIME ZONE,
    created_at    TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_status ON notifications(status);
CREATE INDEX IF NOT EXISTS idx_notifications_type   ON notifications(type);
