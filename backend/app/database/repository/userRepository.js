import { userColumns, userTable } from "../models/userModel.js";

export async function createUser(client, payload) {
  const sql = `
    INSERT INTO ${userTable} (
      ${userColumns.firstName},
      ${userColumns.lastName},
      ${userColumns.email},
      ${userColumns.passwordHash},
      ${userColumns.coupleId}
    )
    VALUES ($1, $2, $3, $4, $5)
    RETURNING
      ${userColumns.id},
      ${userColumns.firstName},
      ${userColumns.lastName},
      ${userColumns.email},
      ${userColumns.coupleId}
  `;

  const values = [
    payload.firstName,
    payload.lastName,
    payload.email,
    payload.passwordHash,
    payload.coupleId,
  ];

  const result = await client.query(sql, values);
  return result.rows[0];
}

export async function findUserAuthByEmail(client, email) {
  const sql = `
    SELECT
      u.${userColumns.id},
      u.${userColumns.firstName},
      u.${userColumns.lastName},
      u.${userColumns.email},
      u.${userColumns.passwordHash},
      u.${userColumns.coupleId},
      c.partner_one_name,
      c.partner_two_name
    FROM ${userTable} u
    LEFT JOIN couples c ON c.id = u.${userColumns.coupleId}
    WHERE u.${userColumns.email} = $1
    LIMIT 1
  `;

  const result = await client.query(sql, [email]);
  return result.rows[0] || null;
}

export async function updateLastLoginAt(client, userId) {
  const sql = `
    UPDATE ${userTable}
    SET ${userColumns.lastLoginAt} = NOW()
    WHERE ${userColumns.id} = $1
  `;

  await client.query(sql, [userId]);
}
