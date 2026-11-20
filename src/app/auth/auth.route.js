import { Router } from "express";
import * as authController from "./auth.controller.js";
import { validationMiddleware } from "../../middleware/validation.js";
import {
  loginData,
  loginWithGoogleData,
  registerData,
  sendOTPData,
  verifyEmailData,
} from "./auth.dto.js";

export const authRouter = Router();

authRouter.post(
  "/register",
  validationMiddleware(registerData),
  authController.register,
);
authRouter.patch(
  "/verify-otp",
  validationMiddleware(verifyEmailData),
  authController.verifyOTP,
);
authRouter.post(
  "/resend-otp",
  validationMiddleware(sendOTPData),
  authController.resendOTP,
);
authRouter.post(
  "/login",
  validationMiddleware(loginData),
  authController.login,
);
authRouter.post(
  "/login-google",
  validationMiddleware(loginWithGoogleData),
  authController.loginWithGoogle,
);
