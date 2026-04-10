import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { mapsService } from "../services/maps";

const createSchema = z.object({
  origin: z.string().min(3),
  destination: z.string().min(3),
  originLat: z.number(),
  originLng: z.number(),
  destLat: z.number(),
  destLng: z.number(),
  expectedEta: z.string(),
  vehicleId: z.string().optional(),
});

export async function shipmentRoutes(app: FastifyInstance) {
  // Listar fretes
  app.get(
    "/shipments",
    { preHandler: [app.authenticate] },
    async (request) => {
      const status = (request.query as { status?: string }).status;
      const shipments = await prisma.shipment.findMany({
        where: status ? { status: status as any } : undefined,
        include: {
          vehicle: { include: { driver: true } },
          company: true,
          shipper: { select: { id: true, name: true, email: true } },
          incidents: { where: { status: { not: "RESOLVED" } } },
        },
        orderBy: { createdAt: "desc" },
        take: 100,
      });
      return { shipments };
    }
  );

  // Detalhe do frete
  app.get(
    "/shipments/:id",
    { preHandler: [app.authenticate] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const shipment = await prisma.shipment.findUnique({
        where: { id },
        include: {
          vehicle: { include: { driver: true } },
          company: true,
          shipper: { select: { id: true, name: true, email: true } },
          custodyEvents: {
            include: { driver: true },
            orderBy: { createdAt: "asc" },
          },
          incidents: {
            include: { driver: true },
            orderBy: { createdAt: "desc" },
          },
        },
      });
      if (!shipment) return reply.code(404).send({ error: "Não encontrado" });

      // Última posição do veículo (se houver)
      let lastLocation = null;
      if (shipment.vehicleId) {
        lastLocation = await prisma.location.findFirst({
          where: { vehicleId: shipment.vehicleId },
          orderBy: { timestamp: "desc" },
        });
      }

      return { shipment, lastLocation };
    }
  );

  // Criar novo frete (com cálculo automático de ETA)
  app.post(
    "/shipments",
    { preHandler: [app.authenticate] },
    async (request, reply) => {
      const parsed = createSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: parsed.error.flatten() });
      }
      const data = parsed.data;
      const payload = request.user as { sub: string };

      const user = await prisma.user.findUnique({
        where: { id: payload.sub },
      });
      if (!user?.companyId)
        return reply.code(400).send({ error: "Usuário sem empresa" });

      const eta = await mapsService.computeETA(
        data.originLat,
        data.originLng,
        data.destLat,
        data.destLng
      );

      const shipment = await prisma.shipment.create({
        data: {
          code: `QO-${Date.now().toString(36).toUpperCase()}`,
          origin: data.origin,
          destination: data.destination,
          originLat: data.originLat,
          originLng: data.originLng,
          destLat: data.destLat,
          destLng: data.destLng,
          expectedEta: new Date(data.expectedEta),
          estimatedEta: new Date(eta.estimatedArrival),
          vehicleId: data.vehicleId,
          shipperId: user.id,
          companyId: user.companyId,
        },
      });

      app.io.emit("shipment:update", { shipmentId: shipment.id });

      return reply.code(201).send({ shipment, eta });
    }
  );

  // Dashboard KPIs
  app.get(
    "/shipments/kpis",
    { preHandler: [app.authenticate] },
    async () => {
      const [total, inTransit, delayed, delivered, openIncidents, vehicles] =
        await Promise.all([
          prisma.shipment.count(),
          prisma.shipment.count({ where: { status: "IN_TRANSIT" } }),
          prisma.shipment.count({ where: { status: "DELAYED" } }),
          prisma.shipment.count({ where: { status: "DELIVERED" } }),
          prisma.incident.count({ where: { status: { not: "RESOLVED" } } }),
          prisma.vehicle.count(),
        ]);

      const otifRate = total > 0 ? (delivered / total) * 100 : 0;

      return {
        totalShipments: total,
        inTransit,
        delayed,
        delivered,
        otifRate: Math.round(otifRate * 10) / 10,
        openIncidents,
        activeVehicles: vehicles,
      };
    }
  );
}
