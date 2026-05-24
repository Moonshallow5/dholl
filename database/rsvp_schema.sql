-- RSVP schema aligned with:
--   frontend/src/pages/RsvpQuestionBuilder.vue
--   frontend/src/components/RsvpQuestionChainItem.vue
--   frontend/src/pages/RsvpPreview.vue + RsvpResponses (answers keyed by stable question id/key)
--
-- NOT USED for current UI (add later if needed):
--   settings_json      -> replaced by accept_label / decline_label columns on attendance rows
--   rsvp_question_options -> only when you add meal/multiple-choice lists (not the two RSVP labels)
--   rsvp_question_conditions -> optional advanced rules; tree (parent_id + branch_kind) covers IF follow-ups
--
-- Frontend JSON shape (conceptual):
--   QuestionNode { id, title, type, acceptLabel?, declineLabel?, followUp?, followUpAccept?, followUpDecline? }
--   Rows store one node each; edges are parent_id + branch_kind.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ---------------------------------------------------------------------------
CREATE TABLE rsvp_forms (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id   UUID NOT NULL,
  title       TEXT NOT NULL DEFAULT '',
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  version     INTEGER NOT NULL DEFAULT 1,
  created_by  UUID,
  updated_by  UUID,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_rsvp_forms_couple ON rsvp_forms (couple_id);

-- ---------------------------------------------------------------------------
CREATE TYPE rsvp_question_type AS ENUM ('attendance', 'paragraph');

-- Maps frontend branches:
--   root          -> top-level drag-sort row (parent_id NULL)
--   accept        -> head of chain under attendance "attending" answer (followUpAccept)
--   decline       -> head of chain under attendance "declining" answer (followUpDecline)
--   continuation  -> linear chain (followUp) after paragraph or deeper in same branch
CREATE TYPE rsvp_question_branch_kind AS ENUM ('root', 'accept', 'decline', 'continuation');

CREATE TABLE rsvp_questions (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  form_id        UUID NOT NULL REFERENCES rsvp_forms (id) ON DELETE CASCADE,

  -- Stable key for API + response answers (never reuse after delete); frontend uses string ids today.
  question_key   TEXT NOT NULL,

  parent_id      UUID REFERENCES rsvp_questions (id) ON DELETE CASCADE,
  branch_kind    rsvp_question_branch_kind NOT NULL,

  type           rsvp_question_type NOT NULL,
  title          TEXT NOT NULL DEFAULT '',

  -- Only for type = attendance (editable "Joyfully Accept" / "Regretfully Decline" in UI)
  accept_label   TEXT,
  decline_label  TEXT,

  -- Root question order (drag handle); use 0 for nested rows if unused.
  position       INTEGER NOT NULL DEFAULT 0,

  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT uq_rsvp_questions_form_question_key UNIQUE (form_id, question_key),

  CONSTRAINT chk_rsvp_questions_parent_branch CHECK (
    (parent_id IS NULL AND branch_kind = 'root')
    OR (parent_id IS NOT NULL AND branch_kind <> 'root')
  ),

  CONSTRAINT chk_rsvp_questions_attendance_labels CHECK (
    (type = 'paragraph' AND accept_label IS NULL AND decline_label IS NULL)
    OR (type = 'attendance')
  )
);

CREATE INDEX idx_rsvp_questions_form ON rsvp_questions (form_id);
CREATE INDEX idx_rsvp_questions_parent ON rsvp_questions (parent_id);
CREATE INDEX idx_rsvp_questions_form_position_root ON rsvp_questions (form_id, position)
  WHERE parent_id IS NULL;

COMMENT ON TABLE rsvp_questions IS
  'Tree: roots ordered by position. Attendance node may have child with branch_kind accept OR decline; chains continue with continuation. Paragraph node chains with continuation only.';
COMMENT ON COLUMN rsvp_questions.question_key IS
  'Maps frontend question.id for stable answers; generate UUID or slug server-side.';
COMMENT ON COLUMN rsvp_questions.accept_label IS
  'Attendance only: label for yes/attending choice.';
COMMENT ON COLUMN rsvp_questions.decline_label IS
  'Attendance only: label for no/declining choice.';

-- ---------------------------------------------------------------------------
CREATE TYPE rsvp_response_status AS ENUM ('draft', 'submitted');

CREATE TABLE rsvp_responses (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  form_id        UUID NOT NULL REFERENCES rsvp_forms (id) ON DELETE RESTRICT,
  form_version   INTEGER NOT NULL,

  guest_id       UUID,
  guest_name     TEXT,
  guest_email    TEXT,
  phone_number   TEXT,

  status         rsvp_response_status NOT NULL DEFAULT 'draft',
  submitted_at   TIMESTAMPTZ,

  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_rsvp_responses_form ON rsvp_responses (form_id);
CREATE INDEX idx_rsvp_responses_guest ON rsvp_responses (guest_id);

-- One row per answered question (flattened tree order on guest UI matches flattenQuestionChains).
-- Frontend preview uses answers[question.id]; persist question_key here (same value as question_key column).
CREATE TABLE rsvp_response_answers (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  response_id        UUID NOT NULL REFERENCES rsvp_responses (id) ON DELETE CASCADE,
  question_key       TEXT NOT NULL,

  -- Examples:
  --   attendance: {"choice":"accept"} or {"label":"Joyfully Accept"} matching accept_label copy at submit time
  --   paragraph:    {"text":"..."}
  answer_value_json  JSONB NOT NULL,

  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT uq_rsvp_response_answers_response_question UNIQUE (response_id, question_key)
);

CREATE INDEX idx_rsvp_response_answers_response ON rsvp_response_answers (response_id);
