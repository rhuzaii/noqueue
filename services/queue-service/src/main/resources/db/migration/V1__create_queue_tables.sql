CREATE TABLE IF NOT EXISTS queues (
    id                       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id              UUID NOT NULL,
    location_id              UUID,
    service_id               UUID,
    name                     VARCHAR(255) NOT NULL,
    status                   VARCHAR(20) NOT NULL DEFAULT 'OPEN',
    current_token            INTEGER NOT NULL DEFAULT 0,
    next_token               INTEGER NOT NULL DEFAULT 0,
    max_capacity             INTEGER NOT NULL DEFAULT 500,
    avg_service_time_minutes INTEGER NOT NULL DEFAULT 10,
    active_staff_count       INTEGER NOT NULL DEFAULT 1,
    opens_at                 TIME,
    closes_at                TIME,
    queue_date               DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at               TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at               TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS queue_entries (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    queue_id                UUID NOT NULL REFERENCES queues(id) ON DELETE CASCADE,
    user_id                 UUID,
    customer_name           VARCHAR(255),
    customer_phone          VARCHAR(30),
    token_number            INTEGER NOT NULL,
    status                  VARCHAR(20) NOT NULL DEFAULT 'WAITING',
    entry_type              VARCHAR(20) NOT NULL DEFAULT 'REMOTE',
    position                INTEGER NOT NULL DEFAULT 1,
    estimated_wait_minutes  INTEGER,
    joined_at               TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    called_at               TIMESTAMP WITH TIME ZONE,
    completed_at            TIMESTAMP WITH TIME ZONE,
    actual_wait_minutes     INTEGER,
    actual_service_minutes  INTEGER
);

-- Prevent duplicate active entry for same user in same queue
CREATE UNIQUE INDEX IF NOT EXISTS idx_qe_user_active
    ON queue_entries(queue_id, user_id)
    WHERE status IN ('WAITING', 'CALLED') AND user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_qe_queue_status  ON queue_entries(queue_id, status);
CREATE INDEX IF NOT EXISTS idx_qe_user          ON queue_entries(user_id);
CREATE INDEX IF NOT EXISTS idx_queue_business   ON queues(business_id);
