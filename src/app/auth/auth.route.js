import { Router } from "express";
import * as authController from "./auth.controller.js";

export const authRouter = Router();

authRouter.post("/register", authController.register);
authRouter.patch("/verify-otp", authController.verifyOTP);
authRouter.post("/resend-otp", authController.resendOTP);
authRouter.post("/login", authController.login);
