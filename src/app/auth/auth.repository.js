import { OTP } from "./../../common/db/otp.model.js";
export async function createOTP(code, userId, expiresAt) {
  return await OTP.create({
    code,
    userId,
    expiresAt,
  });
}
export async function findOTPByUserId(userId) {
  return await OTP.findOne({ userId });
}

export async function deleteOTPByUserId(userId) {
  return await OTP.deleteOne({ userId });
}

export async function deleteAllOTPsByUserId(userId) {
  return await OTP.deleteMany({ userId });
}
