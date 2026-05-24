import { withTransaction } from "../../database/client.js";
import {
  countRsvpGuestsByCouple,
  insertRsvpGuest,
  listRsvpGuestAnswersByGuestIds,
  listRsvpGuestsByCouple,
  listRsvpGuestsByCouplePaginated,
  replaceRsvpGuestAnswers,
  updateRsvpGuest,
} from "../../database/repository/rsvpResponseRepository.js";

function ensureValidCoupleId(coupleId) {
  const cid = Number(coupleId);
  if (!Number.isInteger(cid)) {
    const err = new Error("Invalid couple id");
    err.status = 400;
    throw err;
  }
  return cid;
}

function normalizeGuestInput(payload) {
  const first_name = String(payload?.firstName || "").trim();
  const last_name = String(payload?.lastName || "").trim();
  const emailRaw = String(payload?.email || "").trim();
  const phoneRaw = String(payload?.phoneNumber || "").trim();
  const preferredRaw = String(payload?.preferredChannel || "").trim().toLowerCase();
  const preferred_channel =
    preferredRaw === "whatsapp" || preferredRaw === "email" ? preferredRaw : null;

  if (!first_name || !last_name || (!emailRaw && !phoneRaw)) {
    const err = new Error("firstName, lastName and either phoneNumber or email are required");
    err.status = 400;
    throw err;
  }

  return {
    first_name,
    last_name,
    email: emailRaw || null,
    phone_number: phoneRaw || null,
    preferred_channel,
    answers: payload?.answers && typeof payload.answers === "object" ? payload.answers : {},
  };
}

function normalizeAnswersMap(answersMap) {
  const out = [];
  const entries = Object.entries(answersMap || {});
  for (const [question_id, raw] of entries) {
    const text = String(raw ?? "").trim();
    if (!text) {
      continue;
    }
    const lowered = text.toLowerCase();
    out.push({
      question_id,
      answer_text: text,
      answer_choice: lowered === "accept" || lowered === "decline" ? lowered : null,
    });
  }
  return out;
}

function toGuestResponseRow(guest, answers) {
  const answersMap = {};
  for (const a of answers) {
    answersMap[String(a.question_id)] = a.answer_text || a.answer_choice || "";
  }
  return {
    id: Number(guest.id),
    firstName: guest.first_name || "",
    lastName: guest.last_name || "",
    guestName: `${guest.first_name || ""} ${guest.last_name || ""}`.trim(),
    email: guest.email || "",
    phoneNumber: guest.phone_number || "",
    preferredChannel: guest.preferred_channel || null,
    answers: answersMap,
  };
}

async function attachAnswersToGuests(pool, guests) {
  if (!guests.length) {
    return [];
  }
  const guestIds = guests.map(g => Number(g.id));
  const allAnswers = await listRsvpGuestAnswersByGuestIds(pool, guestIds);
  const answersByGuest = new Map();
  for (const ans of allAnswers) {
    const gid = Number(ans.guest_id);
    if (!answersByGuest.has(gid)) {
      answersByGuest.set(gid, []);
    }
    answersByGuest.get(gid).push(ans);
  }
  return guests.map(g => toGuestResponseRow(g, answersByGuest.get(Number(g.id)) || []));
}

export async function listGuestResponses(pool, coupleId, search = "") {
  const cid = ensureValidCoupleId(coupleId);
  const guests = await listRsvpGuestsByCouple(pool, cid, search);
  return attachAnswersToGuests(pool, guests);
}

export async function listGuestResponsesPaginated(
  pool,
  coupleId,
  { search = "", page = 1, pageSize = 10 } = {},
) {
  const cid = ensureValidCoupleId(coupleId);
  const [total, paginated] = await Promise.all([
    countRsvpGuestsByCouple(pool, cid, search),
    listRsvpGuestsByCouplePaginated(pool, cid, { search, page, pageSize }),
  ]);
  const responses = await attachAnswersToGuests(pool, paginated.rows);
  return {
    responses,
    total,
    page: paginated.page,
    pageSize: paginated.pageSize,
  };
}

export async function createGuestResponse(pool, coupleId, payload) {
  const cid = ensureValidCoupleId(coupleId);
  const guest = normalizeGuestInput(payload);
  const normalizedAnswers = normalizeAnswersMap(guest.answers);

  await withTransaction(async client => {
    const guestId = await insertRsvpGuest(client, { ...guest, couple_id: cid });
    await replaceRsvpGuestAnswers(client, guestId, normalizedAnswers);
  });

  return listGuestResponses(pool, cid);
}

export async function updateGuestResponse(pool, coupleId, guestId, payload) {
  const cid = ensureValidCoupleId(coupleId);
  const gid = Number(guestId);
  if (!Number.isInteger(gid)) {
    const err = new Error("Invalid guest id");
    err.status = 400;
    throw err;
  }
  const guest = normalizeGuestInput(payload);
  const normalizedAnswers = normalizeAnswersMap(guest.answers);

  await withTransaction(async client => {
    await updateRsvpGuest(client, {
      id: gid,
      couple_id: cid,
      ...guest,
    });
    await replaceRsvpGuestAnswers(client, gid, normalizedAnswers);
  });

  return listGuestResponses(pool, cid);
}
