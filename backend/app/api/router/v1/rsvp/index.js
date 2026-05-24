import { Router } from "express";

import requireAuth from "../../../../middleware/requireAuth.js";
import {
  getRsvpQuestions,
  patchRsvpQuestions,
} from "../../../../api/controller/v1.0/rsvp/questions.js";
import {
  getRsvpResponses,
  postRsvpResponse,
  putRsvpResponse,
} from "../../../../api/controller/v1.0/rsvp/responses.js";

const router = Router();

router.get("/questions", requireAuth, getRsvpQuestions);
router.patch("/questions", requireAuth, patchRsvpQuestions);
router.get("/responses", requireAuth, getRsvpResponses);
router.post("/responses", requireAuth, postRsvpResponse);
router.put("/responses/:guestId", requireAuth, putRsvpResponse);

export default router;
