import pool from "../../../../database/client.js";
import {
  createGuestResponse,
  listGuestResponses,
  listGuestResponsesPaginated,
  updateGuestResponse,
} from "../../../../service/rsvp/rsvpResponseService.js";

function badRequest(message) {
  const err = new Error(message);
  err.status = 400;
  return err;
}

function parseOptionalInt(value, fallback = null) {
  if (value === undefined || value === null || value === "") {
    return fallback;
  }
  const n = Number.parseInt(String(value), 10);
  return Number.isFinite(n) ? n : fallback;
}

export async function getRsvpResponses(req, res, next) {
  try {
    const coupleId = req.auth.coupleId;
    const search = String(req.query.search || "").trim();
    const page = parseOptionalInt(req.query.page, null);

    if (page === null) {
      const responses = await listGuestResponses(pool, coupleId, search);
      res.status(200).json({ responses });
      return;
    }

    const pageSize = parseOptionalInt(req.query.pageSize, 10) ?? 10;
    const result = await listGuestResponsesPaginated(pool, coupleId, {
      search,
      page,
      pageSize,
    });
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

export async function postRsvpResponse(req, res, next) {
  try {
    const coupleId = req.auth.coupleId;
    const guest = req.body?.guest;
    if (!guest || typeof guest !== "object") {
      throw badRequest("body.guest must be an object");
    }
    const responses = await createGuestResponse(pool, coupleId, guest);
    res.status(200).json({ responses });
  } catch (error) {
    next(error);
  }
}

export async function putRsvpResponse(req, res, next) {
  try {
    const coupleId = req.auth.coupleId;
    const guestId = req.params?.guestId;
    const guest = req.body?.guest;
    if (!guest || typeof guest !== "object") {
      throw badRequest("body.guest must be an object");
    }
    const responses = await updateGuestResponse(pool, coupleId, guestId, guest);
    res.status(200).json({ responses });
  } catch (error) {
    next(error);
  }
}
