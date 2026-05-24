import {
  rsvpQuestionColumns,
  rsvpQuestionTable,
} from "../models/rsvpQuestionModel.js";

const SQL_LIST_ROWS_BY_COUPLE = `
  SELECT
    ${rsvpQuestionColumns.id},
    ${rsvpQuestionColumns.coupleId},
    ${rsvpQuestionColumns.parentId},
    ${rsvpQuestionColumns.branchKind}::text AS ${rsvpQuestionColumns.branchKind},
    ${rsvpQuestionColumns.type}::text AS ${rsvpQuestionColumns.type},
    ${rsvpQuestionColumns.title},
    ${rsvpQuestionColumns.position},
    ${rsvpQuestionColumns.isRequired},
    ${rsvpQuestionColumns.settingsJson}
  FROM ${rsvpQuestionTable}
  WHERE ${rsvpQuestionColumns.coupleId} = $1
  ORDER BY
    CASE WHEN ${rsvpQuestionColumns.parentId} IS NULL THEN 0 ELSE 1 END,
    ${rsvpQuestionColumns.position} ASC,
    ${rsvpQuestionColumns.id} ASC
`;

const SQL_FIND_FOREIGN_OWNED_IDS = `
  SELECT ${rsvpQuestionColumns.id}::text AS ${rsvpQuestionColumns.id}
  FROM ${rsvpQuestionTable}
  WHERE ${rsvpQuestionColumns.id} = ANY($1::uuid[])
    AND ${rsvpQuestionColumns.coupleId} <> $2
  LIMIT 8
`;

const SQL_DELETE_ROWS_BY_IDS = `
  DELETE FROM ${rsvpQuestionTable}
  WHERE ${rsvpQuestionColumns.coupleId} = $1
    AND ${rsvpQuestionColumns.id} = ANY($2::uuid[])
`;

const SQL_UPSERT_ROW = `
  INSERT INTO ${rsvpQuestionTable} (
    ${rsvpQuestionColumns.id},
    ${rsvpQuestionColumns.coupleId},
    ${rsvpQuestionColumns.parentId},
    ${rsvpQuestionColumns.branchKind},
    ${rsvpQuestionColumns.type},
    ${rsvpQuestionColumns.title},
    ${rsvpQuestionColumns.position},
    ${rsvpQuestionColumns.isRequired},
    ${rsvpQuestionColumns.settingsJson}
  )
  VALUES (
    $1, $2, $3, $4::rsvp_question_branch_kind, $5::rsvp_question_type,
    $6, $7, $8, $9::jsonb
  )
  ON CONFLICT (${rsvpQuestionColumns.id}) DO UPDATE SET
    ${rsvpQuestionColumns.coupleId} = EXCLUDED.${rsvpQuestionColumns.coupleId},
    ${rsvpQuestionColumns.parentId} = EXCLUDED.${rsvpQuestionColumns.parentId},
    ${rsvpQuestionColumns.branchKind} = EXCLUDED.${rsvpQuestionColumns.branchKind},
    ${rsvpQuestionColumns.type} = EXCLUDED.${rsvpQuestionColumns.type},
    ${rsvpQuestionColumns.title} = EXCLUDED.${rsvpQuestionColumns.title},
    ${rsvpQuestionColumns.position} = EXCLUDED.${rsvpQuestionColumns.position},
    ${rsvpQuestionColumns.isRequired} = EXCLUDED.${rsvpQuestionColumns.isRequired},
    ${rsvpQuestionColumns.settingsJson} = EXCLUDED.${rsvpQuestionColumns.settingsJson}
  WHERE ${rsvpQuestionTable}.${rsvpQuestionColumns.coupleId} = $2
`;

export async function listRsvpQuestionRowsByCouple(client, coupleId) {
  const result = await client.query(SQL_LIST_ROWS_BY_COUPLE, [coupleId]);
  return result.rows;
}

export async function findRsvpQuestionIdsOwnedByOtherCouple(client, coupleId, ids) {
  if (!ids.length) {
    return [];
  }
  const result = await client.query(SQL_FIND_FOREIGN_OWNED_IDS, [ids, coupleId]);
  return result.rows;
}

export async function deleteRsvpQuestionRowsByIds(client, coupleId, ids) {
  if (!ids.length) {
    return;
  }
  await client.query(SQL_DELETE_ROWS_BY_IDS, [coupleId, ids]);
}

export async function upsertRsvpQuestionRow(client, row) {
  await client.query(SQL_UPSERT_ROW, [
    row.id,
    row.couple_id,
    row.parent_id,
    row.branch_kind,
    row.type,
    row.title,
    row.position,
    row.is_required,
    JSON.stringify(row.settings_json),
  ]);
}
