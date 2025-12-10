
import mongoose from "mongoose";

const { Schema } = mongoose;

const messageSchema = new Schema(
  {
    conversation: {
      type: Schema.Types.ObjectId,
      ref: "conversation",
      required: true,
    },

    sender: {
      type: Schema.Types.ObjectId,
      ref: "user",
      required: true,
    },

    receiver: {
      type: Schema.Types.ObjectId,
      ref: "user",
      required: true,
    },

    content: {
      type: String,
      trim: true,
      default: "",
    },

    image: {
      url: {
        type: String,
        default: null,
      },
      publicId: {
        type: String,
        default: null,
      },
    },

    status: {
      type: String,
      enum: ["sent", "delivered", "read"],
      default: "sent",
    },

    readBy: [
      {
        type: Schema.Types.ObjectId,
        ref: "user",
      },
    ],
  },
  {
    timestamps: true,
  }
);


messageSchema.index({ conversation: 1, createdAt: -1 });

export const messageModel =
  mongoose.models.message || mongoose.model("message", messageSchema);
