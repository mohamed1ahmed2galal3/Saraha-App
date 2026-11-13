import { Router } from "express";
import { authRouter } from "./app/auth/auth.route.js";

export const router = Router();

router.use("/auth", authRouter);
