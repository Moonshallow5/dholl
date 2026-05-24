import { registerUserWithCouple } from "../../../../service/auth/registerService.js";

export default async function register(req, res, next) {
  try {
    const payload = {
      firstName: req.body.firstName,
      lastName: req.body.lastName,
      spouseFirstName: req.body.spouseFirstName,
      spouseLastName: req.body.spouseLastName,
      email: req.body.email,
      password: req.body.password,
    };

    const result = await registerUserWithCouple(payload);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}
