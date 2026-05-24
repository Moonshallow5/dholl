export const guestTable = "rsvp_guests";
export const guestAnswerTable = "rsvp_guest_answers";

export const guestColumns = {
  id: "id",
  coupleId: "couple_id",
  firstName: "first_name",
  lastName: "last_name",
  email: "email",
  phoneNumber: "phone_number",
  preferredChannel: "preferred_channel",
  createdAt: "created_at",
  updatedAt: "updated_at",
};

export const guestAnswerColumns = {
  id: "id",
  guestId: "guest_id",
  questionId: "question_id",
  answerText: "answer_text",
  answerChoice: "answer_choice",
  createdAt: "created_at",
  updatedAt: "updated_at",
};
