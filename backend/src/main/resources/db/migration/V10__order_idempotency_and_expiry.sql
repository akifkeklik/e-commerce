-- A retried checkout must not create a second order: one order per customer and Idempotency-Key.
ALTER TABLE orders ADD COLUMN idempotency_key VARCHAR(80);
ALTER TABLE orders ADD COLUMN request_hash VARCHAR(64);
CREATE UNIQUE INDEX uk_orders_user_idempotency_key ON orders (user_id, idempotency_key);

-- The expiry job looks for old unpaid orders.
CREATE INDEX idx_orders_status_created ON orders (status, created_at);
