import {
  listQuestionRows,
  patchQuestionRows,
} from "../../../../service/rsvp/rsvpQuestionService.js";
import pool from "../../../../database/client.js";

function badRequest(message) {
  const err = new Error(message);
  err.status = 400;
  return err;
}

export async function getRsvpQuestions(req, res, next) {
  try {
    const coupleId = req.auth.coupleId;
    const rows = await listQuestionRows(pool, coupleId);
    res.status(200).json({ rows });
  } catch (error) {
    next(error);
  }
}

export async function patchRsvpQuestions(req, res, next) {
  try {
    const coupleId = req.auth.coupleId;
    const payload = req.body;
    const hasArrays =
      Array.isArray(payload?.inserts) ||
      Array.isArray(payload?.updates) ||
      Array.isArray(payload?.deletes);
    if (!hasArrays) {
      throw badRequest("body must contain inserts, updates, or deletes arrays");
    }
    const saved = await patchQuestionRows(pool, coupleId, payload);
    res.status(200).json({ rows: saved });
  } catch (error) {
    next(error);
  }
}
