import { Router } from "express";

import registerController from "../../../controller/v1.0/auth/register.js";
import loginController from "../../../controller/v1.0/auth/login.js";

const router = Router();

router.post("/register", registerController);
router.post("/login", loginController);

export default router;
