CREATE TABLE IF NOT EXISTS idempotency_receipts (
  user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  key UUID NOT NULL,
  fingerprint CHAR(64) NOT NULL,
  status SMALLINT,
  body JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT NOW() + INTERVAL '24 hours',
  PRIMARY KEY (user_id, key)
);

CREATE INDEX IF NOT EXISTS idempotency_receipts_expires_at_idx ON idempotency_receipts (expires_at);
