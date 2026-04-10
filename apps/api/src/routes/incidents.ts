import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { aiService } from "../services/ai";

const createSchema = z.object({
  shipmentId: z.string(),
  driverId: z.string(),
  description: z.string().min(5),
  lat: z.number().optional(),
  lng: z.number().optional(),
});

export async function incidentRoutes(app: FastifyInstance) {
  // Listar ocorrências
  app.get(
    "/incidents",
    { preHandler: [app.authenticate] },
    async (request) => {
      const { status } = request.query as { status?: string };
      const incidents = await prisma.incident.findMany({
        where: status ? { status: status as any } : undefined,
        include: {
          driver: true,
          shipment: { select: { id: true, code: true, origin: true, destination: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 100,
      });
      return { incidents };
    }
  );

  // Criar ocorrência (com classificação por IA)
  app.post(
    "/incidents",
    { preHandler: [app.authenticate] },
    async (request, reply) => {
      const parsed = createSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: parsed.error.flatten() });
      }
      const data = parsed.data;

      // Classificação automática via IA
      const classification = await aiService.classifyIncident(data.description);

      const incident = await prisma.incident.create({
        data: {
          shipmentId: data.shipmentId,
          driverId: data.driverId,
          description: data.description,
          category: classification.category,
          severity: classification.severity,
          lat: data.lat,
          lng: data.lng,
        },
        include: { driver: true, shipment: true },
      });

      // Alerta em tempo real para o dashboard
      app.io.emit("incident:alert", {
        incidentId: incident.id,
        shipmentId: incident.shipmentId,
        category: incident.category,
        severity: incident.severity,
        description: incident.description,
      });

      return reply.code(201).send({ incident, classification });
    }
  );

  // Atualizar status da ocorrência
  app.patch(
    "/incidents/:id",
    { preHandler: [app.authenticate] },
    async (request) => {
      const { id } = request.params as { id: string };
      const { status } = request.body as { status: string };
      const incident = await prisma.incident.update({
        where: { id },
        data: {
          status: status as any,
          resolvedAt: status === "RESOLVED" ? new Date() : null,
        },
      });
      return { incident };
    }
  );

  // Endpoint utilitário: classificação isolada (preview no front antes de salvar)
  // Sem autenticação pois é apenas uma prévia — não persiste dados
  app.post("/incidents/classify", async (request, reply) => {
      const { description } = request.body as { description?: string };
      if (!description || description.length < 5) {
        return reply.code(400).send({ error: "Descrição muito curta" });
      }
      const classification = await aiService.classifyIncident(description);
      return classification;
    }
  );
}
