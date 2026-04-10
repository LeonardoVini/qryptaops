import type { FastifyInstance } from "fastify";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export async function authRoutes(app: FastifyInstance) {
  app.post("/auth/login", async (request, reply) => {
    const parsed = loginSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: parsed.error.flatten() });
    }

    const { email, password } = parsed.data;
    const user = await prisma.user.findUnique({
      where: { email },
      include: { company: true },
    });

    if (!user) {
      return reply.code(401).send({ error: "Credenciais inválidas" });
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      return reply.code(401).send({ error: "Credenciais inválidas" });
    }

    const token = app.jwt.sign(
      { sub: user.id, email: user.email, role: user.role },
      { expiresIn: process.env.JWT_EXPIRES_IN ?? "7d" }
    );

    const { password: _, ...userSafe } = user;
    return { token, user: userSafe };
  });

  app.get("/auth/me", { preHandler: [app.authenticate] }, async (request) => {
    const payload = request.user as { sub: string };
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      include: { company: true },
    });
    if (!user) return { user: null };
    const { password: _, ...userSafe } = user;
    return { user: userSafe };
  });

  // Retorna o veículo e frete ativo do motorista/transportadora logado
  app.get("/auth/me/vehicle", { preHandler: [app.authenticate] }, async (request) => {
    const payload = request.user as { sub: string };
    const user = await prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user?.companyId) return { vehicle: null, shipment: null };

    const vehicle = await prisma.vehicle.findFirst({
      where: { carrierId: user.companyId },
      include: {
        driver: true,
        shipments: {
          where: { status: { in: ["IN_TRANSIT", "PENDING"] } },
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    });

    if (!vehicle) return { vehicle: null, shipment: null };

    return {
      vehicle: { id: vehicle.id, plate: vehicle.plate, model: vehicle.model, driver: vehicle.driver },
      shipment: vehicle.shipments[0] ?? null,
    };
  });
}
