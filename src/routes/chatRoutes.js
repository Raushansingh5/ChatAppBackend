import express from "express";
import authMiddleware from "../middlewares/authMiddleware.js";

import {
  createOrGetConversation,
  getConversations,
  getMessages,
  uploadMessageImage,
} from "../controllers/chatController.js";

import { uploadMessageImage as uploadMessageImageMiddleware } from "../utils/uploadHelper.js";

const router = express.Router();


router.post(
  "/conversations",
  authMiddleware,
  createOrGetConversation
);

router.get(
  "/conversations",
  authMiddleware,
  getConversations
);

router.get(
  "/messages/:conversationId",
  authMiddleware,
  getMessages
);


router.post(
  "/messages/:conversationId/image",
  authMiddleware,
  uploadMessageImageMiddleware(), 
  uploadMessageImage               
);

export default router;
