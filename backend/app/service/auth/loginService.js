import pool from "../../database/client.js";
import {
  findUserAuthByEmail,
  updateLastLoginAt,
} from "../../database/repository/userRepository.js";
import { hashPasswordSha256, signAuthToken } from "./authUtils.js";

function unauthorized(message) {
  const error = new Error(message);
  error.status = 401;
  return error;
}

function badRequest(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

export async function loginUser(payload) {
  const email = payload.email?.trim().toLowerCase();
  const password = payload.password || "";

  if (!/.+@.+\..+/.test(email || "")) throw badRequest("email is invalid");
  if (!password) throw badRequest("password is required");

  const user = await findUserAuthByEmail(pool, email);
  if (!user) throw unauthorized("Cant find user");

  const incomingPasswordHash = hashPasswordSha256(password);
  if (incomingPasswordHash !== user.password_hash) {
    throw unauthorized("Invalid email or password");
  }

  await updateLastLoginAt(pool, user.id);

  const token = signAuthToken({
    sub: user.id,
    email: user.email,
    coupleId: user.couple_id,
  });

  return {
    message: "Login successful",
    token,
    user: {
      id: user.id,
      firstName: user.first_name,
      lastName: user.last_name,
      email: user.email,
      coupleId: user.couple_id,
    },
    couple: user.couple_id
      ? {
          id: user.couple_id,
          partnerOneName: user.partner_one_name,
          partnerTwoName: user.partner_two_name,
        }
      : null,
  };
}
