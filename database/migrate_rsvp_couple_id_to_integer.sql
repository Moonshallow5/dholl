-- Align rsvp_questions.couple_id with couples.id (integer).
-- Safe when rsvp_questions is empty (no UUID→int cast needed).
ALTER TABLE rsvp_questions DROP CONSTRAINT IF EXISTS uq_rsvp_questions_couple_key;
ALTER TABLE rsvp_questions DROP COLUMN couple_id;
ALTER TABLE rsvp_questions ADD COLUMN couple_id INTEGER NOT NULL REFERENCES couples (id) ON DELETE CASCADE;
ALTER TABLE rsvp_questions ADD CONSTRAINT uq_rsvp_questions_couple_key UNIQUE (couple_id, question_key);
CREATE INDEX IF NOT EXISTS idx_rsvp_questions_couple ON rsvp_questions (couple_id);
