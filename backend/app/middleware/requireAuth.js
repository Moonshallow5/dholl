import { verifyAuthToken } from "../service/auth/authUtils.js";

export default function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return res.status(401).json({ message: "Missing or invalid Authorization header" });
  }
  try {
    const payload = verifyAuthToken(match[1].trim());
    const coupleId = payload.coupleId;
    if (coupleId == null) {
      return res.status(403).json({ message: "Token has no couple context" });
    }
    req.auth = {
      userId: payload.sub,
      email: payload.email,
      coupleId: Number(coupleId),
    };
    return next();
  } catch {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}
