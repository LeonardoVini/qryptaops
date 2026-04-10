import type { FastifyInstance } from "fastify";
import { prisma } from "../lib/prisma";

export async function vehicleRoutes(app: FastifyInstance) {
  app.get(
    "/vehicles",
    { preHandler: [app.authenticate] },
    async () => {
      const vehicles = await prisma.vehicle.findMany({
        include: { driver: true },
        orderBy: { plate: "asc" },
      });
      return { vehicles };
    }
  );
}
