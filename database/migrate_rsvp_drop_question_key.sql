-- Use rsvp_questions.id (UUID) as the only stable question identifier (matches frontend question.id).
-- couple_id remains required to scope rows to a couple.
ALTER TABLE rsvp_questions DROP CONSTRAINT IF EXISTS uq_rsvp_questions_couple_key;
ALTER TABLE rsvp_questions DROP COLUMN IF EXISTS question_key;
