import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { prisma } from "../lib/prisma";

const createSchema = z.object({
  shipmentId: z.string(),
  driverId: z.string(),
  type: z.enum(["PICKUP", "HANDOFF", "DELIVERY", "CHECKPOINT"]),
  location: z.string(),
  lat: z.number(),
  lng: z.number(),
  signature: z.string().optional(),
  notes: z.string().optional(),
});

export async function custodyRoutes(app: FastifyInstance) {
  // Linha do tempo de custódia de um frete
  app.get(
    "/custody/shipment/:shipmentId",
    { preHandler: [app.authenticate] },
    async (request) => {
      const { shipmentId } = request.params as { shipmentId: string };
      const events = await prisma.custodyEvent.findMany({
        where: { shipmentId },
        include: { driver: true },
        orderBy: { createdAt: "asc" },
      });
      return { events };
    }
  );

  // Registrar evento de custódia (coleta, troca, entrega...)
  app.post(
    "/custody",
    { preHandler: [app.authenticate] },
    async (request, reply) => {
      const parsed = createSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: parsed.error.flatten() });
      }
      const data = parsed.data;

      const event = await prisma.custodyEvent.create({
        data,
        include: { driver: true },
      });

      // Atualiza status do frete conforme tipo de evento
      if (data.type === "PICKUP") {
        await prisma.shipment.update({
          where: { id: data.shipmentId },
          data: { status: "IN_TRANSIT" },
        });
      } else if (data.type === "DELIVERY") {
        await prisma.shipment.update({
          where: { id: data.shipmentId },
          data: { status: "DELIVERED", actualEta: new Date() },
        });
        // Recompensa o motorista (gamificação)
        await prisma.driver.update({
          where: { id: data.driverId },
          data: { points: { increment: 50 } },
        });
      }

      app.io.emit("shipment:update", {
        shipmentId: data.shipmentId,
        custodyEvent: event,
      });

      return reply.code(201).send({ event });
    }
  );
}
