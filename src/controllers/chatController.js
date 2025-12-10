import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/apiError.js";
import ApiResponse from "../utils/apiResponse.js";

import { conversationModel } from "../models/conversationModel.js";
import { messageModel } from "../models/messageModel.js";
import { userModel } from "../models/userModel.js";
import { uploadBufferToCloudinary } from "../utils/uploadHelper.js";


const DEFAULT_LIMIT = 20;


export const createOrGetConversation = asyncHandler(async (req, res) => {
  const currentUserId = req.userId;
  const { participantId } = req.body;

  if (!currentUserId) {
    throw new ApiError("Unauthorized", 401);
  }

  if (!participantId) {
    throw new ApiError("participantId is required", 400);
  }

  if (participantId === currentUserId.toString()) {
    throw new ApiError("You cannot start a conversation with yourself", 400);
  }

  const otherUser = await userModel.findById(participantId);
  if (!otherUser) {
    throw new ApiError("User not found", 404);
  }

  let conversation = await conversationModel
    .findOne({
      participants: { $all: [currentUserId, participantId], $size: 2 },
    })
    .populate("participants", "name email avatarUrl isOnline lastOnlineAt")
    .populate("lastMessage");

  if (!conversation) {
    
    conversation = await conversationModel.create({
      participants: [currentUserId, participantId],
    });

    conversation = await conversation
      .populate("participants", "name email avatarUrl isOnline lastOnlineAt")
      .populate("lastMessage");
  }

  
  const participants = conversation.participants.map((p) => p.toObject());
  const other = participants.find(
    (p) => p._id.toString() !== currentUserId.toString()
  );

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        conversation: {
          _id: conversation._id,
          participants,
          lastMessage: conversation.lastMessage || null,
          otherUser: other || null,
          createdAt: conversation.createdAt,
          updatedAt: conversation.updatedAt,
        },
      },
      "Conversation ready"
    )
  );
});


export const getConversations = asyncHandler(async (req, res) => {
  const currentUserId = req.userId;
  if (!currentUserId) {
    throw new ApiError("Unauthorized", 401);
  }

  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(
    Math.max(Number(req.query.limit) || DEFAULT_LIMIT, 1),
    100
  );
  const skip = (page - 1) * limit;

  const [conversations, total] = await Promise.all([
    conversationModel
      .find({ participants: currentUserId })
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("participants", "name email avatarUrl isOnline lastOnlineAt")
      .populate("lastMessage"),
    conversationModel.countDocuments({ participants: currentUserId }),
  ]);

  const items = conversations.map((conv) => {
    const convObj = conv.toObject();
    const participants = convObj.participants || [];
    const otherUser = participants.find(
      (p) => p._id.toString() !== currentUserId.toString()
    );

    return {
      _id: convObj._id,
      participants,
      otherUser: otherUser || null,
      lastMessage: convObj.lastMessage || null,
      createdAt: convObj.createdAt,
      updatedAt: convObj.updatedAt,
    };
  });

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        conversations: items,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
      "Conversations fetched"
    )
  );
});


export const getMessages = asyncHandler(async (req, res) => {
  const currentUserId = req.userId;
  const { conversationId } = req.params;

  if (!currentUserId) {
    throw new ApiError("Unauthorized", 401);
  }

  if (!conversationId) {
    throw new ApiError("conversationId is required", 400);
  }

  const conversation = await conversationModel
    .findById(conversationId)
    .select("participants");

  if (!conversation) {
    throw new ApiError("Conversation not found", 404);
  }

  const isParticipant = conversation.participants.some(
    (p) => p.toString() === currentUserId.toString()
  );
  if (!isParticipant) {
    throw new ApiError("You are not a participant in this conversation", 403);
  }

  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(
    Math.max(Number(req.query.limit) || DEFAULT_LIMIT, 1),
    100
  );
  const skip = (page - 1) * limit;

  const [messages, total] = await Promise.all([
    messageModel
      .find({ conversation: conversationId })
      .sort({ createdAt: -1 }) // latest first
      .skip(skip)
      .limit(limit),
    messageModel.countDocuments({ conversation: conversationId }),
  ]);

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        messages,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
      "Messages fetched"
    )
  );
});


export const uploadMessageImage = asyncHandler(async (req, res) => {
  const currentUserId = req.userId;
  const { conversationId } = req.params;

  if (!currentUserId) {
    throw new ApiError("Unauthorized", 401);
  }

  if (!conversationId) {
    throw new ApiError("conversationId is required", 400);
  }

  const file = req.file;
  if (!file) {
    throw new ApiError("No image file uploaded", 400);
  }

 
  const conversation = await conversationModel
    .findById(conversationId)
    .select("participants");
  if (!conversation) {
    throw new ApiError("Conversation not found", 404);
  }

  const isParticipant = conversation.participants.some(
    (p) => p.toString() === currentUserId.toString()
  );
  if (!isParticipant) {
    throw new ApiError("You are not a participant in this conversation", 403);
  }

  const uploadResult = await uploadBufferToCloudinary(file.buffer, {
    folder: "chatapp/messages",
    transformation: [{ width: 1600, crop: "limit" }],
  });

  const data = {
    imageUrl: uploadResult.secure_url,
    imagePublicId: uploadResult.public_id,
  };

  return res
    .status(201)
    .json(new ApiResponse(201, data, "Message image uploaded"));
});
