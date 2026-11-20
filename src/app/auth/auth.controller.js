import * as authService from "./auth.service.js";

export async function register(req, res, next) {
  try {
    const userResponse = await authService.register(req.body);
    res.json({
      message:
        "User registered successfully. Please check your email for the OTP.",
      success: true,
      data: userResponse,
    });
  } catch (error) {
    next(error);
  }
}

export async function verifyOTP(req, res, next) {
  try {
    const { email, code } = req.body;
    await authService.verifyAccount(email, code);
    res.json({
      message: "Account verified successfully.",
      success: true,
    });
  } catch (error) {
    next(error);
  }
}

export async function resendOTP(req, res, next) {
  try {
    const { email } = req.body;
    await authService.resendOTP(email);
    res.json({
      message: "OTP resent successfully.",
      success: true,
    });
  } catch (error) {
    next(error);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const token = await authService.login(email, password);
    res.json({
      message: "Login successful.",
      success: true,
      token,
    });
  } catch (error) {
    next(error);
  }
}

export async function loginWithGoogle(req, res, next) {
  try {
    const { idToken } = req.body;
    const token = await authService.loginWithGoogle(idToken);
    res.json({
      message: "Login with Google successful.",
      success: true,
      token,
    });
  } catch (error) {
    next(error);
  }
}
