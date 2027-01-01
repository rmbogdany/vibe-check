-- The random pick for a tie the ballots can't settle: JSON with the winner and the options it was picked from.
ALTER TABLE polls ADD COLUMN pick TEXT CHECK (json_valid(pick));
