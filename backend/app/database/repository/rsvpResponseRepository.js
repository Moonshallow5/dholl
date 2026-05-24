import {
  guestAnswerColumns,
  guestAnswerTable,
  guestColumns,
  guestTable,
} from "../models/guestModel.js";

const GUEST_SEARCH_WHERE = `
  ${guestColumns.coupleId} = $1
  AND (
    $2::text = ''
    OR ${guestColumns.firstName} ILIKE $3
    OR ${guestColumns.lastName} ILIKE $3
    OR TRIM(CONCAT_WS(' ', ${guestColumns.firstName}, ${guestColumns.lastName})) ILIKE $3
  )
`;

const SQL_LIST_GUESTS_BY_COUPLE = `
  SELECT
    ${guestColumns.id},
    ${guestColumns.coupleId},
    ${guestColumns.firstName},
    ${guestColumns.lastName},
    ${guestColumns.email},
    ${guestColumns.phoneNumber},
    ${guestColumns.preferredChannel},
    ${guestColumns.createdAt},
    ${guestColumns.updatedAt}
  FROM ${guestTable}
  WHERE ${GUEST_SEARCH_WHERE}
  ORDER BY ${guestColumns.lastName} ASC, ${guestColumns.firstName} ASC, ${guestColumns.id} ASC
`;

const SQL_COUNT_GUESTS_BY_COUPLE = `
  SELECT COUNT(*)::int AS total
  FROM ${guestTable}
  WHERE ${GUEST_SEARCH_WHERE}
`;

const SQL_LIST_GUESTS_BY_COUPLE_PAGINATED = `
  ${SQL_LIST_GUESTS_BY_COUPLE}
  LIMIT $4 OFFSET $5
`;

const SQL_LIST_ANSWERS_BY_GUEST_IDS = `
  SELECT
    ${guestAnswerColumns.id},
    ${guestAnswerColumns.guestId},
    ${guestAnswerColumns.questionId}::text AS ${guestAnswerColumns.questionId},
    ${guestAnswerColumns.answerText},
    ${guestAnswerColumns.answerChoice},
    ${guestAnswerColumns.createdAt},
    ${guestAnswerColumns.updatedAt}
  FROM ${guestAnswerTable}
  WHERE ${guestAnswerColumns.guestId} = ANY($1::bigint[])
  ORDER BY ${guestAnswerColumns.id} ASC
`;

const SQL_INSERT_GUEST = `
  INSERT INTO ${guestTable} (
    ${guestColumns.coupleId},
    ${guestColumns.firstName},
    ${guestColumns.lastName},
    ${guestColumns.email},
    ${guestColumns.phoneNumber},
    ${guestColumns.preferredChannel}
  )
  VALUES ($1, $2, $3, $4, $5, $6)
  RETURNING ${guestColumns.id}
`;

const SQL_UPDATE_GUEST = `
  UPDATE ${guestTable}
  SET
    ${guestColumns.firstName} = $3,
    ${guestColumns.lastName} = $4,
    ${guestColumns.email} = $5,
    ${guestColumns.phoneNumber} = $6,
    ${guestColumns.preferredChannel} = $7,
    ${guestColumns.updatedAt} = NOW()
  WHERE ${guestColumns.id} = $1
    AND ${guestColumns.coupleId} = $2
`;

const SQL_DELETE_GUEST_ANSWERS = `
  DELETE FROM ${guestAnswerTable}
  WHERE ${guestAnswerColumns.guestId} = $1
`;

const SQL_INSERT_GUEST_ANSWER = `
  INSERT INTO ${guestAnswerTable} (
    ${guestAnswerColumns.guestId},
    ${guestAnswerColumns.questionId},
    ${guestAnswerColumns.answerText},
    ${guestAnswerColumns.answerChoice}
  )
  VALUES ($1, $2::uuid, $3, $4)
`;

function guestSearchParams(coupleId, search) {
  const term = String(search || "").trim();
  const pattern = term ? `%${term}%` : "";
  return [coupleId, term, pattern];
}

export async function listRsvpGuestsByCouple(client, coupleId, search = "") {
  const result = await client.query(
    SQL_LIST_GUESTS_BY_COUPLE,
    guestSearchParams(coupleId, search),
  );
  return result.rows;
}

export async function countRsvpGuestsByCouple(client, coupleId, search = "") {
  const result = await client.query(
    SQL_COUNT_GUESTS_BY_COUPLE,
    guestSearchParams(coupleId, search),
  );
  return Number(result.rows[0]?.total ?? 0);
}

export async function listRsvpGuestsByCouplePaginated(
  client,
  coupleId,
  { search = "", page = 1, pageSize = 10 } = {},
) {
  const safePage = Math.max(1, Number(page) || 1);
  const safePageSize = Math.min(100, Math.max(1, Number(pageSize) || 10));
  const offset = (safePage - 1) * safePageSize;
  const result = await client.query(SQL_LIST_GUESTS_BY_COUPLE_PAGINATED, [
    ...guestSearchParams(coupleId, search),
    safePageSize,
    offset,
  ]);
  return {
    rows: result.rows,
    page: safePage,
    pageSize: safePageSize,
  };
}

export async function listRsvpGuestAnswersByGuestIds(client, guestIds) {
  if (!guestIds.length) {
    return [];
  }
  const result = await client.query(SQL_LIST_ANSWERS_BY_GUEST_IDS, [guestIds]);
  return result.rows;
}

export async function insertRsvpGuest(client, row) {
  const result = await client.query(SQL_INSERT_GUEST, [
    row.couple_id,
    row.first_name,
    row.last_name,
    row.email,
    row.phone_number,
    row.preferred_channel,
  ]);
  return result.rows[0]?.id ?? null;
}

export async function updateRsvpGuest(client, row) {
  await client.query(SQL_UPDATE_GUEST, [
    row.id,
    row.couple_id,
    row.first_name,
    row.last_name,
    row.email,
    row.phone_number,
    row.preferred_channel,
  ]);
}

export async function replaceRsvpGuestAnswers(client, guestId, answers) {
  await client.query(SQL_DELETE_GUEST_ANSWERS, [guestId]);
  for (const answer of answers) {
    await client.query(SQL_INSERT_GUEST_ANSWER, [
      guestId,
      answer.question_id,
      answer.answer_text,
      answer.answer_choice,
    ]);
  }
}
