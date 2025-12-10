
import Joi from "joi";

const name = Joi.string().trim().min(2).max(100);
const email = Joi.string().trim().lowercase().email().max(254);
const password = Joi.string().min(8).max(128);

const otp = Joi.string()
  .trim()
  .pattern(/^\d{6}$/)
  .messages({ "string.pattern.base": "OTP must be exactly 6 digits" });


export const registerSchema = Joi.object({
  name: name.required(),
  email: email.required(),
  password: password.required(),
});

export const loginSchema = Joi.object({
  email: email.required(),
  password: Joi.string().required(),
});

export const verifyEmailOtpSchema = Joi.object({
  email: email.required(),
  otp: otp.required(),
});

export const resendVerifySchema = Joi.object({
  email: email.required(),
});

export const forgotPasswordSchema = Joi.object({
  email: email.required(),
});

export const resetPasswordSchema = Joi.object({
  email: email.required(),
  otp: otp.required(),
  newPassword: password.required(),
});

export const changePasswordSchema = Joi.object({
  oldPassword: Joi.string().required(),
  newPassword: password
    .required()
    .disallow(Joi.ref("oldPassword"))
    .messages({
      "any.invalid": "New password must be different from old password",
    }),
});



export const updateProfileSchema = Joi.object({
  name: name.optional(),
})
  .min(1)
  .messages({
    "object.min": "At least one field must be provided",
    "object.base": "Invalid payload",
  });



export default {
  registerSchema,
  loginSchema,
  verifyEmailOtpSchema,
  resendVerifySchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
  updateProfileSchema
};
