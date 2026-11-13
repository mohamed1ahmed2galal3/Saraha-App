import { sendEmail } from "../../common/email/nodemailer.js";
import { otpTemplate } from "../../templates/emails/otp.template.js";

import * as userRepository from "../user/user.repository.js";
import * as authRepository from "./auth.repository.js";

import bcrypt from "bcrypt";
import crypto from "crypto";
import { convertToMS } from "./../../common/utils/time.js";
import jwt from "jsonwebtoken";

export async function register(userData) {
  // 1. Check if user already exists
  const user = await userRepository.findUserByEmail(userData.email);

  if (user) {
    throw new Error("User already exists");
  }

  // 2. Hash password
  userData.password = await bcrypt.hash(userData.password, 10);

  // 3. Create user
  const savedUser = await userRepository.createUser(userData);

  // 4. Generate 6-digit OTP
  const code = crypto.randomInt(100000, 1000000);

  // 5. Save OTP (expires in 10 minutes)
  await authRepository.createOTP(
    code,
    savedUser._id,
    Date.now() + convertToMS(10, "m"),
  );

  // 6. Send verification email
  await sendEmail(
    savedUser.email,
    "Verify Your Email - Saraha App",
    otpTemplate(code, 10),
  );

  // 7. Remove password from response
  const userResponse = savedUser.toObject();
  delete userResponse.password;

  return userResponse;
}

export async function verifyAccount(email, code) {
  // 1 - Find user by email
  const user = await userRepository.findUserByEmail(email);
  // 2 - If user not found, throw error
  if (!user) throw new Error("User not found");
  // 3 - Find OTP by userId and code
  const otp = await authRepository.findOTPByUserId(user._id);
  // 4 - If OTP not found or expired, throw error
  if (!otp) throw new Error("OTP not found or expired");
  if (otp.code !== code) throw new Error("Invalid OTP");
  // 5 - If OTP is valid, update user's isVerified field to true
  await userRepository.updateUser(user._id, { isVerified: true });
  // 6 - Delete the OTP after successful verification
  await authRepository.deleteOTPByUserId(user._id);
}

export async function resendOTP(email) {
  // 1 - Find user by email
  const user = await userRepository.findUserByEmail(email);
  // 2 - If user not found, throw error
  if (!user) throw new Error("User not found");
  // 3 - delete any existing OTP for the user
  await authRepository.deleteOTPByUserId(user._id);
  // 4 - Generate new OTP
  const code = crypto.randomInt(100000, 999999);
  // 5 - Save new OTP (expires in 10 minutes)
  await authRepository.createOTP(
    code,
    user._id,
    Date.now() + convertToMS(5, "m"),
  );
  // 6 - Send verification email
  await sendEmail(
    user.email,
    "Verify Your Email - Saraha App",
    otpTemplate(code, 5),
  );
}

export async function login(email, password) {
  // 1 - Find user by email
  const user = await userRepository.findUserByEmail(email);
  // 2 - If user not found, throw error
  if (!user) throw new Error("User not found");
  // 3 - If user is not verified, throw error
  if (!user.isVerified) throw new Error("User is not verified");
  // 4 - Compare password with hashed password using bcrypt compare
  const isMatch = await bcrypt.compare(password, user.password);
  // 5 - If password is incorrect, throw error
  if (!isMatch) throw new Error("Invalid credentials");
  // 6 - If password is correct, generate a JWT token and return it along with user data (excluding password)
  const payload = {
    name: user.userName,
    email: user.email,
    sub: user._id,
  };
  const token = jwt.sign(payload, "abczxy123987mohgalmohamiwhbddmzmxxaz", {
    expiresIn: "1h",
  });
  // const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: "1h" });
  // 7 - return token
  return token;
}
