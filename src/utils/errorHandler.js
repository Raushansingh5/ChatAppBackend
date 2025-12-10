import ApiError from "./apiError.js";

export default function errorHandler(err, req, res, next) {
  if (process.env.NODE_ENV !== "production") {
    console.error(" ERROR:", err);
  } else {
    console.error(" ERROR:", err.message);
  }

  let status = err.statusCode || 500;
  let message = err.message || "Internal Server Error";

  if (err.name === "CastError") {
    status = 400;
    message = "Invalid ID format";
  }

  if (err.name === "ValidationError") {
    status = 400;
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join(", ");
  }

  if (err.code === 11000) {
    status = 409;
    message = `Duplicate field: ${Object.keys(err.keyValue).join(", ")}`;
  }

  if (err.name === "JsonWebTokenError") {
    status = 401;
    message = "Invalid token";
  }

  if (err.name === "TokenExpiredError") {
    status = 401;
    message = "Token expired";
  }

  if (err instanceof ApiError) {
    status = err.statusCode;

    if (err.exposeMessage === false) {
      message = "Something went wrong";
    }
  }

  const stack = process.env.NODE_ENV === "production" ? undefined : err.stack;

  res.status(status).json({
    success: false,
    message,
    stack,
  });
}
