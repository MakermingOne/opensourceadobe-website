-- Short-lived, consented checkout attribution. No form fields or checkout URLs.
CREATE TABLE IF NOT EXISTS ga_checkout (
  app TEXT PRIMARY KEY REFERENCES applications(id),
  client TEXT NOT NULL, session INTEGER NOT NULL, expires INTEGER NOT NULL,
  next_try INTEGER NOT NULL DEFAULT 0, attempts INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS ga_checkout_due ON ga_checkout(next_try, expires);
