-- Options and ballots are JSON because each is always written once and read whole.
-- Timestamps are Unix milliseconds.

CREATE TABLE polls (
  id INTEGER PRIMARY KEY,
  share_token TEXT NOT NULL UNIQUE,
  results_token TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  note TEXT,
  options TEXT NOT NULL CHECK (json_valid(options)),
  expires_at INTEGER NOT NULL
) STRICT;

CREATE INDEX polls_expires_at ON polls (expires_at);

CREATE TABLE responses (
  -- Chosen by the browser, so retrying a send can't count someone twice.
  id TEXT PRIMARY KEY,
  poll_id INTEGER NOT NULL REFERENCES polls (id) ON DELETE CASCADE,
  name TEXT,
  ballot TEXT NOT NULL CHECK (json_valid(ballot)),
  submitted_at INTEGER NOT NULL
) STRICT;

CREATE INDEX responses_poll_id ON responses (poll_id);
