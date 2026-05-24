export const rsvpQuestionTable = "rsvp_questions";

export const rsvpQuestionColumns = {
  id: "id",
  parentId: "parent_id",
  branchKind: "branch_kind",
  type: "type",
  title: "title",
  position: "position",
  isRequired: "is_required",
  settingsJson: "settings_json",
  createdAt: "created_at",
  updatedAt: "updated_at",
  coupleId: "couple_id",
};

export const rsvpQuestionBranchKind = {
  root: "root",
  continuation: "continuation",
  accept: "accept",
  decline: "decline",
};

export const rsvpQuestionType = {
  attendance: "attendance",
  paragraph: "paragraph",
};
