import { coupleColumns, coupleTable } from "../models/coupleModel.js";

export async function createCouple(client, payload) {
  const sql = `
    INSERT INTO ${coupleTable} (
      ${coupleColumns.partnerOneName},
      ${coupleColumns.partnerTwoName}
    )
    VALUES ($1, $2)
    RETURNING
      ${coupleColumns.id},
      ${coupleColumns.partnerOneName},
      ${coupleColumns.partnerTwoName}
  `;

  const values = [
    payload.partnerOneName,
    payload.partnerTwoName,
  ];

  const result = await client.query(sql, values);
  return result.rows[0];
}
