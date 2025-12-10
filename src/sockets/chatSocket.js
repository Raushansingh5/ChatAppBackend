// src/sockets/chatSocket.js

import { userModel } from "../models/userModel.js";
import { conversationModel } from "../models/conversationModel.js";
import { messageModel } from "../models/messageModel.js";
import { verifyAccessToken } from "../utils/tokens.js";


export function initChatSocket(io) {

  io.use(async (socket, next) => {
    try {
      let token = socket.handshake.auth?.token || null;

      if (!token) {
        const authHeader = socket.handshake.headers?.authorization || "";
        if (authHeader.startsWith("Bearer ")) {
          token = authHeader.split(" ")[1];
        }
      }

      if (!token) {
        return next(new Error("AUTH_ERROR_NO_TOKEN"));
      }

      const decoded = verifyAccessToken(token);

      socket.user = {
        id: decoded.id,
        email: decoded.email,
      };

      await userModel.findByIdAndUpdate(
        socket.user.id,
        {
          isOnline: true,
          lastOnlineAt: new Date(),
        },
        { new: false }
      );

      return next();
    } catch (err) {
      console.log(err);
      return next(new Error("AUTH_ERROR_INVALID_TOKEN"));
    }
  });


  io.on("connection", (socket) => {
    const userId = socket.user.id.toString();

    socket.join(userId);

    socket.on("join_conversation", async (payload) => {
      try {
        const { conversationId } = payload || {};
        if (!conversationId) return;

        const conversation = await conversationModel
          .findById(conversationId)
          .select("participants")
          .lean();

        if (!conversation) return;

        const isParticipant = conversation.participants.some(
          (p) => p.toString() === userId
        );

        if (!isParticipant) {
          return;
        }

        socket.join(conversationId);
      } catch (err) {
        console.log(err);
        socket.emit("error", { message: "Failed to join conversation" });
      }
    });

   
    socket.on("leave_conversation", (payload) => {
      const { conversationId } = payload || {};
      if (!conversationId) return;
      socket.leave(conversationId);
    });

    /**
     * EVENT: send_message
     * payload: { conversationId, content?, imageUrl?, imagePublicId? }
     * callback (optional): (error, message) => {}
     *
     * Flow:
     * - Validate payload (must have conversationId AND content or image)
     * - Verify user is a participant of the conversation
     * - Determine receiverId (the other participant in 1-1)
     * - Create message in DB
     * - Update conversation.lastMessage
     * - Emit "new_message" to conversation room
     * - Emit "new_message_notification" to receiver's personal room
     */
    socket.on("send_message", async (payload, callback) => {
      try {
        const { conversationId, content, imageUrl, imagePublicId } =
          payload || {};

        if (!conversationId || (!content && !imageUrl)) {
          if (callback) callback("INVALID_PAYLOAD");
          return;
        }

        const conversation = await conversationModel
          .findById(conversationId)
          .select("participants")
          .lean();

        if (!conversation) {
          if (callback) callback("CONVERSATION_NOT_FOUND");
          return;
        }

        const isParticipant = conversation.participants.some(
          (p) => p.toString() === userId
        );

        if (!isParticipant) {
          if (callback) callback("NOT_A_PARTICIPANT");
          return;
        }

        const receiverId = conversation.participants.find(
          (p) => p.toString() !== userId
        );

        const messageDoc = await messageModel.create({
          conversation: conversationId,
          sender: userId,
          receiver: receiverId,
          content: content || "",
          image: {
            url: imageUrl || null,
            publicId: imagePublicId || null,
          },
          status: "sent",
          readBy: [userId]
        });

        await conversationModel.findByIdAndUpdate(conversationId, {
          lastMessage: messageDoc._id,
        });

        const messageToSend = {
          _id: messageDoc._id,
          conversation: messageDoc.conversation,
          sender: messageDoc.sender,
          receiver: messageDoc.receiver,
          content: messageDoc.content,
          image: messageDoc.image,
          status: messageDoc.status,
          readBy: messageDoc.readBy,
          createdAt: messageDoc.createdAt,
        };

        io.to(conversationId).emit("new_message", messageToSend);

        io.to(receiverId.toString()).emit("new_message_notification", {
          conversationId,
          message: messageToSend,
        });

        if (callback) callback(null, messageToSend);
      } catch (err) {
        if (callback) callback("SERVER_ERROR");
      }
    });


    socket.on("typing", (payload) => {
      const { conversationId, isTyping } = payload || {};
      if (!conversationId) return;

      socket.to(conversationId).emit("typing", {
        conversationId,
        userId,
        isTyping: Boolean(isTyping),
      });
    });


    socket.on("mark_read", async (payload) => {
      try {
        const { conversationId } = payload || {};
        if (!conversationId) return;

        const messages = await messageModel.find({
          conversation: conversationId,
          receiver: userId,
          status: { $ne: "read" },
        });

        if (!messages.length) return;

        const messageIds = messages.map((m) => m._id);

        await messageModel.updateMany(
          { _id: { $in: messageIds } },
          {
            $set: { status: "read" },
            $addToSet: { readBy: userId },
          }
        );

        io.to(conversationId).emit("messages_read", {
          conversationId,
          userId,
          messageIds,
        });
      } catch (err) {
        console.log(err);
      }
    });

    
    socket.on("disconnect", async () => {
      try {
        await userModel.findByIdAndUpdate(socket.user.id, {
          isOnline: false,
          lastOnlineAt: new Date(),
        });
      } catch (err) {
        console.log(err);
      }
    });
  });
}
