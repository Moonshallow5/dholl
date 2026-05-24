import { withTransaction } from "../../database/client.js";
import {
  rsvpQuestionBranchKind,
  rsvpQuestionType,
} from "../../database/models/rsvpQuestionModel.js";
import {
  deleteRsvpQuestionRowsByIds,
  findRsvpQuestionIdsOwnedByOtherCouple,
  listRsvpQuestionRowsByCouple,
  upsertRsvpQuestionRow,
} from "../../database/repository/rsvpQuestionRepository.js";

const UUID_V4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function ensureValidCoupleId(coupleId) {
  const cid = Number(coupleId);
  if (!Number.isInteger(cid)) {
    const err = new Error("Invalid couple id");
    err.status = 400;
    throw err;
  }
  return cid;
}

function isUuidV4(value) {
  return typeof value === "string" && UUID_V4.test(value.trim());
}

function parseSettings(row) {
  const raw = row?.settings_json;
  if (!raw) {
    return {};
  }
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw);
    } catch {
      return {};
    }
  }
  if (typeof raw === "object") {
    return { ...raw };
  }
  return {};
}

async function assertQuestionIdsNotOwnedByOtherCouples(client, coupleId, ids) {
  if (!ids.length) {
    return;
  }
  const rows = await findRsvpQuestionIdsOwnedByOtherCouple(client, coupleId, ids);
  if (rows.length > 0) {
    const err = new Error(
      `Question id(s) already exist for another couple: ${rows.map(r => r.id).join(", ")}`
    );
    err.status = 409;
    throw err;
  }
}

function normalizeDbRow(row) {
  return {
    id: String(row.id),
    couple_id: Number(row.couple_id),
    parent_id: row.parent_id == null ? null : String(row.parent_id),
    branch_kind: row.branch_kind,
    type: row.type,
    title: typeof row.title === "string" ? row.title : "",
    position: Number.isInteger(row.position) ? row.position : 0,
    is_required: Boolean(row.is_required),
    settings_json: parseSettings(row),
  };
}

function normalizeIncomingRow(row, coupleId, defaultPosition = 0) {
  return {
    id: isUuidV4(row?.id) ? String(row.id).trim().toLowerCase() : null,
    couple_id: coupleId,
    parent_id: row?.parent_id == null ? null : String(row.parent_id),
    branch_kind:
      row?.branch_kind === rsvpQuestionBranchKind.root ||
      row?.branch_kind === rsvpQuestionBranchKind.continuation ||
      row?.branch_kind === rsvpQuestionBranchKind.accept ||
      row?.branch_kind === rsvpQuestionBranchKind.decline
        ? row.branch_kind
        : rsvpQuestionBranchKind.continuation,
    type:
      row?.type === rsvpQuestionType.attendance
        ? rsvpQuestionType.attendance
        : rsvpQuestionType.paragraph,
    title: typeof row?.title === "string" ? row.title : "",
    position: Number.isInteger(row?.position) ? row.position : defaultPosition,
    is_required: Boolean(row?.is_required),
    settings_json:
      typeof row?.settings_json === "object" && row?.settings_json ? row.settings_json : {},
  };
}

function assertAllRowsHaveValidIds(rows, fieldName) {
  for (const row of rows) {
    if (!row.id) {
      const err = new Error(`${fieldName} contains row without UUID id`);
      err.status = 400;
      throw err;
    }
  }
}

export async function listQuestionRows(pool, coupleId) {
  const cid = ensureValidCoupleId(coupleId);
  const rows = await listRsvpQuestionRowsByCouple(pool, cid);

  return rows.map(normalizeDbRow);
}

export async function patchQuestionRows(pool, coupleId, diffInput) {
  const cid = ensureValidCoupleId(coupleId);
  const inserts = Array.isArray(diffInput?.inserts)
    ? diffInput.inserts.map((row, index) => normalizeIncomingRow(row, cid, index))
    : [];
  const updates = Array.isArray(diffInput?.updates)
    ? diffInput.updates.map((row, index) => normalizeIncomingRow(row, cid, index))
    : [];
  const deletes = Array.isArray(diffInput?.deletes)
    ? diffInput.deletes
        .map(id => (isUuidV4(id) ? String(id).trim().toLowerCase() : null))
        .filter(Boolean)
    : [];

  assertAllRowsHaveValidIds(inserts, "body.inserts");
  assertAllRowsHaveValidIds(updates, "body.updates");

  await withTransaction(async client => {
    await assertQuestionIdsNotOwnedByOtherCouples(
      client,
      cid,
      [...inserts, ...updates].map(r => r.id)
    );

    if (deletes.length) {
      await deleteRsvpQuestionRowsByIds(client, cid, deletes);
    }

    for (const row of [...inserts, ...updates]) {
      await upsertRsvpQuestionRow(client, row);
    }
  });

  return listQuestionRows(pool, cid);
}
