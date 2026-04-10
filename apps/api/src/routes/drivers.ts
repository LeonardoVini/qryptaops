import type { FastifyInstance } from "fastify";
import { prisma } from "../lib/prisma";

export async function driverRoutes(app: FastifyInstance) {
  app.get("/drivers", async () => {
    const drivers = await prisma.driver.findMany({
      orderBy: { name: "asc" },
    });
    return { drivers };
  });
}
