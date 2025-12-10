import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import rateLimit from "express-rate-limit";
import cookieParser from "cookie-parser";
import morgan from "morgan";

import userRoutes from "./routes/userRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";

import errorHandler from "./utils/errorHandler.js";
import { sanitizeRequest } from "./middlewares/sanitizeMiddleware.js";

const app = express();

app.use(helmet());

app.use(compression());


app.use(
  cors({
    origin: process.env.FRONTEND_URL || true,
    credentials: true,
  })
);


app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(cookieParser());

app.use(morgan("dev"));

const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, 
  max: 300,
});
app.use(globalLimiter);

app.use(sanitizeRequest);

app.get("/api/health", (req, res) => {
  res.json({ status: "OK" });
});


app.use("/apiuser", userRoutes);

app.use("/api/chat", chatRoutes);

app.use((req, res) => {
  res.status(404).json({ message: "Not found" });
});

app.use(errorHandler);

export default app;
