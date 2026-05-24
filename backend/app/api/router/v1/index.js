import { Router } from "express";

import authRouter from "./auth/index.js";
import rsvpRouter from "./rsvp/index.js";

const router = Router();

router.use("/auth", authRouter);
router.use("/rsvp", rsvpRouter);

export default router;
