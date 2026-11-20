// define data transform object of each service

import z from "zod";

// 1 - DTO Of register
export const registerData = z.object({
  userName: z.string().min(3).max(20).trim(),
  email: z.email().toLowerCase(),
  password: z.string().min(8),
});

// 2 - DTO Of login
export const loginData = z.object({
  email: z.string().email().toLowerCase(),
  password: z.string().min(8),
});

// 3 - DTO Of verify email
export const verifyEmailData = z.object({
  email: z.email().toLowerCase(),
  code: z.string().length(6),
});

// 4 - DTO of send OTP
export const sendOTPData = z.object({
  email: z.email().toLowerCase(),
});

// 5 - DTO of login with google
export const loginWithGoogleData = z.object({
  idToken: z.string(),
});
