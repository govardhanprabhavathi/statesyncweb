import cookieParser from "cookie-parser";
import cors from "cors";
import express, { Request, Response } from "express";
import helmet from "helmet";
import http from "http";
import morgan from "morgan";
import {
  connectDatabase,
  disconnectDatabase,
  getDatabaseStatus,
} from "./config/database";
import { env } from "./config/environment";
import { errorHandler, notFoundHandler } from "./middleware/errorMiddleware";
import authRoutes from "./routes/authRoutes";
import deviceRoutes from "./routes/deviceRoutes";
import recoveryRoutes from "./routes/recoveryRoutes";
import syncRoutes from "./routes/syncRoutes";
import workspaceRoutes from "./routes/workspaceRoutes";
import { initializeSocketServer } from "./sockets";

export function createApp() {
  const app = express();

  app.set("trust proxy", 1);

  app.use(helmet());
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || env.clientOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error("Origin not allowed by CORS"));
      },
      credentials: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"],
    })
  );

  app.use(express.json({ limit: "2mb" }));
  app.use(cookieParser());
  app.use(morgan(env.isProduction ? "combined" : "dev"));

  app.get("/api/health", (_req: Request, res: Response) => {
    const dbStatus = getDatabaseStatus();
    res.status(200).json({
      success: true,
      application: "StateSync Studio",
      status: "ok",
      database: {
        status: dbStatus,
        connected: dbStatus === "connected",
      },
      realtime: "socket.io",
      timestamp: new Date().toISOString(),
    });
  });

  app.use("/api/auth", authRoutes);
  app.use("/api/workspaces", workspaceRoutes);
  app.use("/api/devices", deviceRoutes);
  app.use("/api/sync", syncRoutes);
  app.use("/api", recoveryRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export function createServerWithSockets() {
  const app = createApp();
  const server = http.createServer(app);
  const io = initializeSocketServer(server);
  return { app, server, io };
}

async function startServer(): Promise<void> {
  await connectDatabase();

  const { server, io } = createServerWithSockets();

  server.listen(env.port, () => {
    console.log(
      `StateSync Studio server running on port ${env.port} (${env.nodeEnv})`
    );
  });

  const shutdown = async (signal: string) => {
    console.log(`${signal} received. Shutting down gracefully...`);
    io.close();
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });

    setTimeout(() => {
      console.error("Forced shutdown after timeout");
      process.exit(1);
    }, 10_000).unref();
  };

  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
}

if (require.main === module) {
  void startServer();
}
