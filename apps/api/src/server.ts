// ─────────────────────────────────────────────
//  QryptaOps AI — API Server
//  Fastify + JWT + Socket.io + Prisma
// ─────────────────────────────────────────────

import Fastify, { FastifyRequest, FastifyReply } from "fastify";
import cors from "@fastify/cors";
import jwt from "@fastify/jwt";
import { Server as SocketIOServer } from "socket.io";

import { authRoutes } from "./routes/auth";
import { shipmentRoutes } from "./routes/shipments";
import { trackingRoutes } from "./routes/tracking";
import { incidentRoutes } from "./routes/incidents";
import { custodyRoutes } from "./routes/custody";
import { driverRoutes } from "./routes/drivers";
import { vehicleRoutes } from "./routes/vehicles";

declare module "fastify" {
  interface FastifyInstance {
    authenticate: (req: FastifyRequest, reply: FastifyReply) => Promise<void>;
    io: SocketIOServer;
  }
}

async function bootstrap() {
  const app = Fastify({ logger: { level: "info" } });

  const allowedOrigins = process.env.CORS_ORIGIN?.split(",") ?? [];

  await app.register(cors, {
    origin: (origin, cb) => {
      // Permite qualquer localhost (qualquer porta) em dev
      if (!origin || origin.startsWith("http://localhost") || origin.startsWith("http://127.0.0.1")) {
        return cb(null, true);
      }
      if (allowedOrigins.includes(origin)) {
        return cb(null, true);
      }
      cb(new Error("Origin não permitida"), false);
    },
    credentials: true,
  });

  await app.register(jwt, {
    secret: process.env.JWT_SECRET ?? "dev_secret_change_me",
  });

  // Decorator de autenticação
  app.decorate(
    "authenticate",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        await request.jwtVerify();
      } catch {
        reply.code(401).send({ error: "Não autorizado" });
      }
    }
  );

  // ── Socket.io criado antes do listen para podermos decorar ──
  const httpServer = app.server;
  const io = new SocketIOServer(httpServer, {
    cors: { origin: process.env.CORS_ORIGIN?.split(",") ?? "*" },
  });

  // Disponibiliza io para as rotas via app.io
  app.decorate("io", io);

  // ── Rotas REST ────────────────────────────────────────────
  await app.register(authRoutes, { prefix: "/api" });
  await app.register(shipmentRoutes, { prefix: "/api" });
  await app.register(trackingRoutes, { prefix: "/api" });
  await app.register(incidentRoutes, { prefix: "/api" });
  await app.register(custodyRoutes, { prefix: "/api" });
  await app.register(driverRoutes, { prefix: "/api" });
  await app.register(vehicleRoutes, { prefix: "/api" });

  // Healthcheck
  app.get("/health", async () => ({
    status: "ok",
    service: "qryptaops-api",
    timestamp: new Date().toISOString(),
  }));

  const port = Number(process.env.API_PORT ?? 3333);
  const host = process.env.API_HOST ?? "0.0.0.0";

  await app.listen({ port, host });

  io.on("connection", (socket) => {
    app.log.info(`[ws] cliente conectado: ${socket.id}`);

    socket.on("shipment:join", (shipmentId: string) => {
      socket.join(`shipment:${shipmentId}`);
    });

    socket.on("shipment:leave", (shipmentId: string) => {
      socket.leave(`shipment:${shipmentId}`);
    });

    socket.on("disconnect", () => {
      app.log.info(`[ws] cliente desconectado: ${socket.id}`);
    });
  });

  app.log.info(`🚀 QryptaOps API rodando em http://${host}:${port}`);
}

bootstrap().catch((err) => {
  console.error("Falha ao iniciar API:", err);
  process.exit(1);
});
