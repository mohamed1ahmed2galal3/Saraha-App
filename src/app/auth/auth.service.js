import { sendEmail } from "../../common/email/nodemailer.js";
import { otpTemplate } from "../../templates/emails/otp.template.js";

import * as userRepository from "../user/user.repository.js";
import * as authRepository from "./auth.repository.js";

import { convertToSeconds } from "./../../common/utils/time.js";
import { verifyGoogleToken } from "../../common/utils/google.auth.js";
import { comparePassword, hashPassword } from "../../common/utils/bcrypt.js";
import { generateToken } from "../../common/utils/jwt.js";
import { generateOTP } from "./../../common/utils/otp.js";
import {
  invalidCredentialsError,
  invalidOTPError,
  otpNotFoundError,
  userNotFoundError,
  userNotVerifiedError,
} from "../../common/error/error.js";

export async function register(userData) {
  // 1. Check if user already exists
  const user = await userRepository.findUserByEmail(userData.email);

  if (user) {
    throw new Error("User already exists");
  }

  // 2. Hash password
  userData.password = await hashPassword(userData.password);

  // 3. Create user
  const savedUser = await userRepository.createUser(userData);

  // 4. Generate 6-digit OTP
  const code = generateOTP();

  // 5. Save OTP (expires in 10 minutes)
  await authRepository.createOTP(
    code,
    savedUser._id,
    convertToSeconds(10, "m"),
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
  if (!user) throw userNotFoundError;
  // 2.1 - check if user already verified
  if (user.isVerified) {
    throw new Error("User is already verified");
  }
  // 3 - Find OTP by userId and code
  const cachedCode = await authRepository.findOTPByUserId(user._id);
  // 4 - If OTP not found or expired, throw error
  if (!cachedCode) throw otpNotFoundError;
  if (cachedCode !== code) throw invalidOTPError;
  // 5 - If OTP is valid, update user's isVerified field to true
  await userRepository.updateUser(user._id, { isVerified: true });
  // 6 - Delete the OTP after successful verification
  await authRepository.deleteOTPByUserId(user._id);
}

export async function resendOTP(email) {
  // 1 - Find user by email
  const user = await userRepository.findUserByEmail(email);
  // 2 - If user not found, throw error
  if (!user) throw userNotFoundError;
  // 2.1 - check if user already verified
  if (user.isVerified) {
    throw new Error("User is already verified");
  }
  // 3 - delete any existing OTP for the user
  await authRepository.deleteOTPByUserId(user._id);
  // 4 - Generate new OTP
  const code = generateOTP();
  // 5 - Save new OTP (expires in 10 minutes)
  await authRepository.createOTP(code, user._id, convertToSeconds(5, "m"));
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
  if (!user) throw userNotFoundError;
  // 3 - If user is not verified, throw error
  if (!user.isVerified) throw userNotVerifiedError;
  // 4 - Compare password with hashed password using bcrypt compare
  const isMatch = await comparePassword(password, user.password);
  // 5 - If password is incorrect, throw error
  if (!isMatch) throw invalidCredentialsError;
  // 6 - If password is correct, generate a JWT token and return it along with user data (excluding password)
  const payload = {
    name: user.userName,
    email: user.email,
    sub: user._id,
  };
  const token = generateToken(payload, "1h");
  // const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: "1h" });
  // 7 - return token
  return token;
}

export async function loginWithGoogle(idToken) {
  // 1 - Verify Google token and get user info
  const payload = await verifyGoogleToken(idToken);
  // 2 - Check if user already exists in the database
  const user = await userRepository.findUserByEmail(payload.email);
  // 3 - If user exists, generate a JWT token and return it along with user data (excluding password)
  if (user) {
    const userPayload = {
      name: payload.name,
      email: payload.email,
      sub: user._id,
    };
    const token = generateToken(userPayload, "1h");
    return token;
  }
  // 4 - If user does not exist, create a new user in the database with the info from Google, generate a JWT token and return it along with user data (excluding password)
  const createdUser = await userRepository.createUser({
    userName: payload.name,
    email: payload.email,
    provider: "google",
    isVerified: true,
  });
  // 5 - Generate a JWT token for the newly created user
  const userPayload = {
    name: createdUser.userName,
    email: createdUser.email,
    sub: createdUser._id,
  };
  const token = generateToken(userPayload, "1h");
  return token;
}
