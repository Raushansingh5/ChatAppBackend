import mongoose from "mongoose";

const { Schema } = mongoose;

const conversationSchema = new Schema(
  {
    
    participants: [
      {
        type: Schema.Types.ObjectId,
        ref: "user",
        required: true,
      },
    ],

    
    lastMessage: {
      type: Schema.Types.ObjectId,
      ref: "message",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);


conversationSchema.index({ participants: 1 });

export const conversationModel =
  mongoose.models.conversation ||
  mongoose.model("conversation", conversationSchema);
