import crypto from "crypto";
import jwt from "jsonwebtoken";

const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "2h";
const JWT_SECRET = process.env.JWT_SECRET || "dholandvows-dev-secret-change-me";

export function hashPasswordSha256(password) {
  return crypto.createHash("sha256").update(password).digest("hex");
}

export function signAuthToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

export function verifyAuthToken(token) {
  return jwt.verify(token, JWT_SECRET);
}
