# RSVP Questions Flow

This project stores RSVP questions in a **row-based table** (`rsvp_questions`) and builds the UI tree on the frontend.

## End-to-End Request Flow

```mermaid
flowchart TD
  A[User edits RSVP card in RsvpQuestionBuilder.vue] --> B[persistQuestions or flushPersistQuestions]
  B --> C[questionRootsToRows in rsvpQuestionsStorage.js]
  C --> D[buildQuestionRowsDiff previousRows vs nextRows]
  D --> E[PATCH /api/v1/rsvp/questions]
  E --> F[controller patchRsvpQuestions]
  F --> G[service patchQuestionRows]
  G --> H[repository SQL: deleteRsvpQuestionRowsByIds + upsertRsvpQuestionRow]
  H --> I[(rsvp_questions table)]
  I --> J[service listQuestionRows]
  J --> K[repository SQL: listRsvpQuestionRowsByCouple]
  K --> L[controller returns rows]
  L --> M[frontend rowsToQuestionRoots]
  M --> N[UI renders nested cards]
```

## Data Model Semantics

- `id`: unique question row UUID
- `couple_id`: tenant partition key
- `parent_id`: points to parent question row (`NULL` only for roots)
- `branch_kind`:
  - `root` for top-level cards (`parent_id IS NULL`)
  - `continuation` for non-leaf chain steps
  - `accept` for leaf of the "yes" branch
  - `decline` for leaf of the "no" branch
- `type`: `attendance` or `paragraph`
- `settings_json`: UI behavior metadata (e.g. `accept_label`, `decline_label`, `attendance_branch`)

## DDL Rules in Practice

From table constraints:

- root rows must satisfy: `parent_id IS NULL AND branch_kind='root'`
- non-root rows must satisfy: `parent_id IS NOT NULL AND branch_kind<>'root'`
- deleting a parent cascades to children (`ON DELETE CASCADE` on `parent_id` FK)
- deleting a couple cascades to all its RSVP rows

## Repository and Service Responsibilities

- `app/database/models/rsvpQuestionModel.js`
  - table/column names and enum values
- `app/database/repository/rsvpQuestionRepository.js`
  - all SQL statements for list, ownership check, delete-by-ids, upsert
- `app/service/rsvp/rsvpQuestionService.js`
  - validation + normalization of incoming rows
  - transaction orchestration for PATCH diff
