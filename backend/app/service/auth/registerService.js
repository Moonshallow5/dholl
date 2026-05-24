import { withTransaction } from "../../database/client.js";
import { createUser } from "../../database/repository/userRepository.js";
import { createCouple } from "../../database/repository/coupleRepository.js";
import { hashPasswordSha256 } from "./authUtils.js";

function badRequest(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

export async function registerUserWithCouple(payload) {
  const firstName = payload.firstName?.trim();
  const lastName = payload.lastName?.trim();
  const spouseFirstName = payload.spouseFirstName?.trim();
  const spouseLastName = payload.spouseLastName?.trim();
  const email = payload.email?.trim().toLowerCase();
  const password = payload.password || "";

  if (!firstName) throw badRequest("firstName is required");
  if (!lastName) throw badRequest("lastName is required");
  if (!spouseFirstName) throw badRequest("spouseFirstName is required");
  if (!spouseLastName) throw badRequest("spouseLastName is required");
  if (!/.+@.+\..+/.test(email || "")) throw badRequest("email is invalid");
  if (password.length < 8) throw badRequest("password must be at least 8 characters");

  const passwordHash = hashPasswordSha256(password);

  return withTransaction(async (client) => {
    const couple = await createCouple(client, {
      partnerOneName: `${firstName} ${lastName}`.trim(),
      partnerTwoName: `${spouseFirstName} ${spouseLastName}`.trim(),
    });

    const user = await createUser(client, {
      firstName,
      lastName,
      email,
      passwordHash,
      coupleId: couple.id,
    });

    return {
      message: "Registered successfully",
      user: {
        id: user.id,
        firstName: user.first_name,
        lastName: user.last_name,
        email: user.email,
        coupleId: user.couple_id,
      },
      couple: {
        id: couple.id,
        partnerOneName: couple.partner_one_name,
        partnerTwoName: couple.partner_two_name,
      },
    };
  });
}
