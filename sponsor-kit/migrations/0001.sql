-- One database per domain and environment. The registry prevents accidental reuse.
CREATE TABLE IF NOT EXISTS registry (singleton INTEGER PRIMARY KEY CHECK(singleton=1), scope TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS applications (
  id TEXT PRIMARY KEY, token_hash TEXT NOT NULL UNIQUE,
  kind TEXT NOT NULL CHECK(kind IN ('editorial','sponsored')),
  name TEXT NOT NULL, url TEXT NOT NULL, domain TEXT NOT NULL, email TEXT NOT NULL, tagline TEXT NOT NULL,
  pricing TEXT NOT NULL, category TEXT NOT NULL, pages TEXT NOT NULL, created INTEGER NOT NULL,
  price INTEGER NOT NULL, currency TEXT NOT NULL, days INTEGER NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('review','editorial','declined','approved','creating','checkout','live','expired','reversed','attention','withdrawn')),
  deadline INTEGER, starts INTEGER, ends INTEGER, order_id TEXT UNIQUE, product TEXT, store TEXT, merchant TEXT,
  checkout_url TEXT, session_expiry INTEGER,
  CHECK(kind='sponsored' OR status IN ('review','editorial','declined'))
);
CREATE UNIQUE INDEX IF NOT EXISTS active_slot ON applications(category)
  WHERE status IN ('approved','creating','checkout','live');
CREATE UNIQUE INDEX IF NOT EXISTS active_submission ON applications(domain,category,kind)
  WHERE status IN ('review','approved','creating','checkout','live');
CREATE TABLE IF NOT EXISTS history (
  seq INTEGER PRIMARY KEY, app TEXT NOT NULL, state TEXT NOT NULL, changed INTEGER DEFAULT(unixepoch())
);
CREATE TRIGGER IF NOT EXISTS register_app AFTER INSERT ON applications
  BEGIN INSERT INTO history(app,state) VALUES(NEW.id,NEW.status); END;
CREATE TRIGGER IF NOT EXISTS change_app AFTER UPDATE OF status ON applications WHEN OLD.status<>NEW.status
  BEGIN INSERT INTO history(app,state) VALUES(NEW.id,NEW.status); END;
CREATE TABLE IF NOT EXISTS events (
  kind TEXT NOT NULL, event_id TEXT NOT NULL, app TEXT NOT NULL, order_id TEXT NOT NULL,
  time INTEGER NOT NULL, PRIMARY KEY(kind,event_id)
);
CREATE TABLE IF NOT EXISTS metrics (
  app TEXT NOT NULL, page TEXT NOT NULL, day INTEGER NOT NULL,
  views INTEGER NOT NULL DEFAULT 0, clicks INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY(app,page,day)
);
CREATE TABLE IF NOT EXISTS limits (bucket TEXT PRIMARY KEY, until_time INTEGER NOT NULL, n INTEGER NOT NULL);
