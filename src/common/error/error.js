export class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
  }
}

export const userNotFoundError = new AppError("User not found", 404);
export const otpNotFoundError = new AppError("OTP not found or expired", 400);
export const invalidOTPError = new AppError("Invalid OTP", 400);
export const userNotVerifiedError = new AppError("User is not verified", 403);
export const invalidCredentialsError = new AppError("Invalid credentials", 401);
