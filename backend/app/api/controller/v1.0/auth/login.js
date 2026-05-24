import { loginUser } from "../../../../service/auth/loginService.js";

export default async function login(req, res, next) {
  try {
    console.log(`[auth/login] Request received`);
    const payload = {
      email: req.body.email,
      password: req.body.password,
    };

    console.log(`[auth/login] Attempt for email: ${payload.email || "unknown"}`);

    const result = await loginUser(payload);
    console.log(`[auth/login] Success for email: ${payload.email || "unknown"}`);
    res.status(200).json(result);
  } catch (error) {
    console.warn(`[auth/login] Failed: ${error.message}`);
    next(error);
  }
}
