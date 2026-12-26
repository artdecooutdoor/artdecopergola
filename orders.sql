CREATE TABLE IF NOT EXISTS kit_orders (
 id TEXT PRIMARY KEY, ref TEXT NOT NULL UNIQUE, email TEXT NOT NULL,
 details TEXT NOT NULL, created INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS kits_by_email ON kit_orders(email,created);
CREATE TABLE IF NOT EXISTS kit_events (
 seq INTEGER PRIMARY KEY AUTOINCREMENT,
 ref TEXT NOT NULL REFERENCES kit_orders(ref),
 stage TEXT NOT NULL CHECK(stage IN ('review','quoted','approved','building','shipped','delivered','cancelled')),
 carrier TEXT, tracking TEXT, eta TEXT, note TEXT,
 created INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS events_by_ref ON kit_events(ref,seq);
CREATE TABLE IF NOT EXISTS kit_access (
 token TEXT PRIMARY KEY, email TEXT NOT NULL, kind TEXT NOT NULL,
 expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS kit_expiry ON kit_access(expires);
CREATE TABLE IF NOT EXISTS kit_mail (
 seq INTEGER PRIMARY KEY REFERENCES kit_events(seq),
 state TEXT NOT NULL DEFAULT 'pending',
 attempts INTEGER NOT NULL DEFAULT 0,
 updated INTEGER NOT NULL DEFAULT (unixepoch()),
 provider_id TEXT
);
CREATE TRIGGER IF NOT EXISTS queue_kit_event AFTER INSERT ON kit_events
BEGIN
 INSERT INTO kit_mail(seq) VALUES(NEW.seq);
END;
