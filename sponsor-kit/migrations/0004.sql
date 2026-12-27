-- One browser receipt per confirmed sponsorship, independent of GA delivery.
CREATE TABLE IF NOT EXISTS pvuv_purchases (
  app TEXT PRIMARY KEY REFERENCES applications(id) ON DELETE CASCADE,
  reported INTEGER NOT NULL
);
