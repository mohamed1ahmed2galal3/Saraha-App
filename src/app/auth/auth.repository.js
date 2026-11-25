import * as redis from "./../../common/cache/redis.js";
export async function createOTP(code, userId, ttl) {
  return await redis.set(`OTP:${userId}`, code, ttl);
}
export async function findOTPByUserId(userId) {
  return await redis.get(`OTP:${userId}`);
}

export async function deleteOTPByUserId(userId) {
  return await redis.del(`OTP:${userId}`);
}
