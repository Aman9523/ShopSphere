
import dns from "node:dns";
import express from "express";
import helmet from "helmet";
import dotenv from "dotenv";
import cors from "cors";
import { createServer } from "node:http";
import { Server } from "socket.io";

import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import activityRoutes from "./routes/activityRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import { initializeSocket } from "./utils/socket.js";
import jwt from "jsonwebtoken";
import User from "./models/User.js";

import {
  notFound,
  errorHandler,
} from "./middleware/errorMiddleware.js";
import { apiLimiter } from "./middleware/rateLimiter.js";

dotenv.config();

const app = express();
const httpServer = createServer(app);

// Trust Render's reverse proxy
if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

app.use(helmet());

// CORS configuration
const allowedOrigins = [
  ...(process.env.NODE_ENV !== "production"
    ? [
      "http://localhost:5173",
      "http://127.0.0.1:5173",
    ]
    : []),
  process.env.CLIENT_URL,
].filter(Boolean);

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error("Not allowed by CORS"));
  },
  methods: ["GET", "POST", "PUT", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization"],
};

// Express CORS
app.use(cors(corsOptions));

// Socket.IO setup
const io = new Server(httpServer, {
  cors: {
    origin: allowedOrigins,
    methods: ["GET", "POST"],
  },
});
initializeSocket(io);
// Make Socket.IO accessible to the application
app.set("io", io);

// Authenticate Socket.IO connections
io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;

    if (!token || !process.env.JWT_SECRET) {
      return next(new Error("Authentication required"));
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET,
      { algorithms: ["HS256"] }
    );

    const user = await User.findById(decoded.id).select("-password");

    if (!user || user.isActive === false) {
      return next(new Error("User account is unavailable"));
    }

    if (!["admin", "user"].includes(user.role)) {
      return next(new Error("Unauthorized role"));
    }

    socket.user = user;

    next();
  } catch (error) {
    next(new Error("Invalid or expired token"));
  }
});

io.on("connection", (socket) => {
  const userId = socket.user._id.toString();

  const room =
    socket.user.role === "admin"
      ? `admin_${userId}`
      : `user_${userId}`;

  socket.join(room);

  console.log(
    `${socket.user.role} connected:`,
    socket.user.email
  );

  socket.on("disconnect", () => {
    console.log(
      `${socket.user.role} disconnected:`,
      socket.user.email
    );
  });
});


// Request body size limits
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: true, limit: "100kb" }));

// Global API rate limiting
app.use("/api", apiLimiter);

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/activities", activityRoutes);
app.use("/api/notifications", notificationRoutes);

// Test route
app.get("/", (req, res) => {
  res.send("ShopSphere API is running!");
});

// Handle unknown routes
app.use(notFound);

// Centralized error handling
app.use(errorHandler);

// Start server
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    dns.setServers(["8.8.8.8", "8.8.4.4"]);

    await connectDB();

    httpServer.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log("Socket.IO server initialized");
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
