import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { prisma } from "../lib/prisma";

const updateLocationSchema = z.object({
  vehicleId: z.string(),
  lat: z.number(),
  lng: z.number(),
  speed: z.number().default(0),
  heading: z.number().default(0),
});

export async function trackingRoutes(app: FastifyInstance) {
  // Receber atualização de GPS do app do motorista
  app.post(
    "/tracking/location",
    { preHandler: [app.authenticate] },
    async (request, reply) => {
      const parsed = updateLocationSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: parsed.error.flatten() });
      }
      const data = parsed.data;

      const location = await prisma.location.create({ data });

      // Broadcast via Socket.io para o dashboard web
      app.io.emit("location:update", {
        vehicleId: data.vehicleId,
        lat: data.lat,
        lng: data.lng,
        speed: data.speed,
        heading: data.heading,
        timestamp: location.timestamp.toISOString(),
      });

      return reply.code(201).send({ ok: true });
    }
  );

  // Histórico de posições de um veículo
  app.get(
    "/tracking/vehicle/:vehicleId/history",
    { preHandler: [app.authenticate] },
    async (request) => {
      const { vehicleId } = request.params as { vehicleId: string };
      const locations = await prisma.location.findMany({
        where: { vehicleId },
        orderBy: { timestamp: "desc" },
        take: 100,
      });
      return { locations };
    }
  );

  // Snapshot atual de todas as últimas posições (para popular o mapa do dashboard)
  app.get(
    "/tracking/snapshot",
    { preHandler: [app.authenticate] },
    async () => {
      const vehicles = await prisma.vehicle.findMany({
        include: {
          driver: true,
          locations: { orderBy: { timestamp: "desc" }, take: 1 },
          shipments: {
            where: { status: "IN_TRANSIT" },
            take: 1,
            orderBy: { createdAt: "desc" },
          },
        },
      });

      const snapshot = vehicles
        .filter((v) => v.locations.length > 0)
        .map((v) => ({
          vehicleId: v.id,
          plate: v.plate,
          driver: v.driver?.name,
          shipmentId: v.shipments[0]?.id,
          shipmentCode: v.shipments[0]?.code,
          lat: v.locations[0].lat,
          lng: v.locations[0].lng,
          speed: v.locations[0].speed,
          heading: v.locations[0].heading,
          timestamp: v.locations[0].timestamp.toISOString(),
        }));

      return { snapshot };
    }
  );
}
