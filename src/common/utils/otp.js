import crypto from "crypto";

export function generateOTP() {
  // Generate a random 6-digit OTP
  const otp = crypto.randomInt(100000, 999999);
  return otp.toString();
}
