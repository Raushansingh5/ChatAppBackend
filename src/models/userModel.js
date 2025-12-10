import mongoose from "mongoose";

const { Schema } = mongoose;

const userSchema = new Schema(
  {
    
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      index: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
    },

    
    avatarUrl: {
      type: String,
      default: null,
    },
    avatarPublicId: {
      type: String,
      default: null,
    },

    isOnline: {
      type: Boolean,
      default: false,
    },
    lastOnlineAt: {
      type: Date,
      default: null,
    },

    emailVerified: {
      type: Boolean,
      default: false,
    },
    emailVerificationOtpHash: {
      type: String,
      default: null,
    },
    emailVerificationOtpExpires: {
      type: Date,
      default: null,
    },
    lastVerificationSentAt: {
      type: Date,
      default: null,
    },

   
    passwordResetOtpHash: {
      type: String,
      default: null,
    },
    passwordResetOtpExpires: {
      type: Date,
      default: null,
    },
    lastPasswordResetSentAt: {
      type: Date,
      default: null,
    },

    
    refreshTokenHash: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
    minimize: false,
  }
);


userSchema.index({ emailVerificationOtpHash: 1 }, { sparse: true });
userSchema.index({ passwordResetOtpHash: 1 }, { sparse: true });
userSchema.index({ createdAt: -1 });
userSchema.index({ name: 1 });

export const userModel =
  mongoose.models.user || mongoose.model("user", userSchema);
