import dotenv from "dotenv";
dotenv.config();

import http from "http";
import { Server as SocketIOServer } from "socket.io";

import app from "./app.js";
import { connectDB } from "./config/dbConfig.js";
import { initChatSocket } from "./sockets/chatSocket.js";

const PORT = process.env.PORT || 6000;
const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
  console.error("MONGO_URI is not defined in .env");
  process.exit(1);
}

const server = http.createServer(app);


const io = new SocketIOServer(server, {
  cors: {
    origin: process.env.FRONTEND_URL || true,
    credentials: true,
  },
});


initChatSocket(io);

connectDB(MONGO_URI)
  .then(() => {
    console.log("Connected to MongoDB");

    server.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error("Failed to connect to database", err);
    process.exit(1);
  });
