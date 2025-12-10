import express from "express";

import {
  register,
  verifyEmailOtp,
  login,
  logout,
  refresh,
  resendVerification,
  forgotPassword,
  resetPassword,
  changePassword,
  getProfile,
  updateProfile,
  updateAvatar,
  getUserById,
  searchUsers,
} from "../controllers/userController.js";

import authMiddleware from "../middlewares/authMiddleware.js";
import logoutMiddleware from "../middlewares/logoutMiddleware.js";
import { resendVerificationLimiter } from "../middlewares/verificationRateLimit.js";
import { loginLimiter } from "../middlewares/loginLimiter.js";
import { validateBody } from "../middlewares/validateMiddleware.js";

import { uploadAvatar } from "../utils/uploadHelper.js";

import {
  registerSchema,
  loginSchema,
  verifyEmailOtpSchema,
  resendVerifySchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
  updateProfileSchema,
} from "../utils/JoiSchemas/userSchema.js";

const router = express.Router();

router.post("/register", validateBody(registerSchema), register);

router.post(
  "/login",
  loginLimiter,
  validateBody(loginSchema),
  login
);

router.post(
  "/verify-email",
  validateBody(verifyEmailOtpSchema),
  verifyEmailOtp
);

router.post(
  "/resend-verification",
  resendVerificationLimiter,
  validateBody(resendVerifySchema),
  resendVerification
);

router.post(
  "/forgot-password",
  validateBody(forgotPasswordSchema),
  forgotPassword
);

router.post(
  "/reset-password",
  validateBody(resetPasswordSchema),
  resetPassword
);

router.post(
  "/change-password",
  authMiddleware,
  validateBody(changePasswordSchema),
  changePassword
);

router.get("/me", authMiddleware, getProfile);

router.patch(
  "/me",
  authMiddleware,
  validateBody(updateProfileSchema),
  updateProfile
);

router.patch(
  "/me/avatar",
  authMiddleware,
  uploadAvatar(),
  updateAvatar
);


router.get(
  "/users/:id",
  authMiddleware,
  getUserById
);

router.get(
  "/users",
  authMiddleware,
  searchUsers
);

router.post("/session/logout", logoutMiddleware, logout);
router.post("/session/refresh", refresh);

export default router;
