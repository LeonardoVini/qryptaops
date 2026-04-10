// ─────────────────────────────────────────────
//  QryptaOps AI — Database Seed
//  Popula o banco com dados realistas de demonstração
// ─────────────────────────────────────────────

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

// Coordenadas dos polos industriais mencionados no documento estratégico
const HUBS = {
  Franca: { lat: -20.5386, lng: -47.4006 },
  SulMG: { lat: -22.105, lng: -45.0563 }, // Pouso Alegre
  ValeItajai: { lat: -26.9077, lng: -49.0707 }, // Blumenau
  Campinas: { lat: -22.9099, lng: -47.0626 },
  SaoPaulo: { lat: -23.5505, lng: -46.6333 },
};

async function main() {
  console.log("🌱 Iniciando seed...");

  // Limpa o banco em ordem de dependência
  await prisma.location.deleteMany();
  await prisma.incident.deleteMany();
  await prisma.custodyEvent.deleteMany();
  await prisma.shipment.deleteMany();
  await prisma.vehicle.deleteMany();
  await prisma.driver.deleteMany();
  await prisma.user.deleteMany();
  await prisma.company.deleteMany();

  // ── Empresas ──────────────────────────────────────────────
  const industria = await prisma.company.create({
    data: {
      name: "Calçados Franca Premium S.A.",
      cnpj: "12.345.678/0001-90",
      type: "INDUSTRY",
    },
  });

  const transportadora = await prisma.company.create({
    data: {
      name: "Trans Sul de Minas Logística",
      cnpj: "98.765.432/0001-10",
      type: "CARRIER",
    },
  });

  // ── Usuários ─────────────────────────────────────────────
  const passwordHash = await bcrypt.hash("demo123", 10);

  await prisma.user.create({
    data: {
      email: "admin@qryptaops.ai",
      name: "Administrador QryptaOps",
      password: passwordHash,
      role: "ADMIN",
    },
  });

  const shipperUser = await prisma.user.create({
    data: {
      email: "embarcador@franca.com",
      name: "Maria Souza",
      password: passwordHash,
      role: "SHIPPER",
      companyId: industria.id,
    },
  });

  await prisma.user.create({
    data: {
      email: "joao@transportadora.com",
      name: "João Mendes",
      password: passwordHash,
      role: "CARRIER",
      companyId: transportadora.id,
    },
  });

  // ── Motoristas ───────────────────────────────────────────
  const drivers = await Promise.all([
    prisma.driver.create({
      data: {
        name: "Carlos Almeida",
        cpf: "111.222.333-44",
        phone: "+55 16 99999-1111",
        points: 1250,
      },
    }),
    prisma.driver.create({
      data: {
        name: "Roberto Lima",
        cpf: "222.333.444-55",
        phone: "+55 35 99999-2222",
        points: 980,
      },
    }),
    prisma.driver.create({
      data: {
        name: "Edson Pereira",
        cpf: "333.444.555-66",
        phone: "+55 47 99999-3333",
        points: 1750,
      },
    }),
  ]);

  // ── Veículos ─────────────────────────────────────────────
  const vehicles = await Promise.all([
    prisma.vehicle.create({
      data: {
        plate: "QOA-1A23",
        model: "Volvo FH 540",
        carrierId: transportadora.id,
        driverId: drivers[0].id,
      },
    }),
    prisma.vehicle.create({
      data: {
        plate: "QOA-2B34",
        model: "Scania R450",
        carrierId: transportadora.id,
        driverId: drivers[1].id,
      },
    }),
    prisma.vehicle.create({
      data: {
        plate: "QOA-3C45",
        model: "Mercedes-Benz Actros",
        carrierId: transportadora.id,
        driverId: drivers[2].id,
      },
    }),
  ]);

  // ── Fretes ───────────────────────────────────────────────
  const now = Date.now();
  const HOUR = 60 * 60 * 1000;

  const shipment1 = await prisma.shipment.create({
    data: {
      code: "QO-DEMO001",
      status: "IN_TRANSIT",
      origin: "Franca, SP",
      destination: "Campinas, SP",
      originLat: HUBS.Franca.lat,
      originLng: HUBS.Franca.lng,
      destLat: HUBS.Campinas.lat,
      destLng: HUBS.Campinas.lng,
      expectedEta: new Date(now + 6 * HOUR),
      estimatedEta: new Date(now + 5 * HOUR),
      vehicleId: vehicles[0].id,
      shipperId: shipperUser.id,
      companyId: industria.id,
    },
  });

  const shipment2 = await prisma.shipment.create({
    data: {
      code: "QO-DEMO002",
      status: "IN_TRANSIT",
      origin: "Pouso Alegre, MG",
      destination: "São Paulo, SP",
      originLat: HUBS.SulMG.lat,
      originLng: HUBS.SulMG.lng,
      destLat: HUBS.SaoPaulo.lat,
      destLng: HUBS.SaoPaulo.lng,
      expectedEta: new Date(now + 4 * HOUR),
      estimatedEta: new Date(now + 4.5 * HOUR),
      vehicleId: vehicles[1].id,
      shipperId: shipperUser.id,
      companyId: industria.id,
    },
  });

  const shipment3 = await prisma.shipment.create({
    data: {
      code: "QO-DEMO003",
      status: "DELAYED",
      origin: "Blumenau, SC",
      destination: "Campinas, SP",
      originLat: HUBS.ValeItajai.lat,
      originLng: HUBS.ValeItajai.lng,
      destLat: HUBS.Campinas.lat,
      destLng: HUBS.Campinas.lng,
      expectedEta: new Date(now - 2 * HOUR),
      estimatedEta: new Date(now + 1 * HOUR),
      vehicleId: vehicles[2].id,
      shipperId: shipperUser.id,
      companyId: industria.id,
    },
  });

  await prisma.shipment.create({
    data: {
      code: "QO-DEMO004",
      status: "DELIVERED",
      origin: "Franca, SP",
      destination: "São Paulo, SP",
      originLat: HUBS.Franca.lat,
      originLng: HUBS.Franca.lng,
      destLat: HUBS.SaoPaulo.lat,
      destLng: HUBS.SaoPaulo.lng,
      expectedEta: new Date(now - 24 * HOUR),
      actualEta: new Date(now - 25 * HOUR),
      vehicleId: vehicles[0].id,
      shipperId: shipperUser.id,
      companyId: industria.id,
    },
  });

  // ── Eventos de custódia ──────────────────────────────────
  await prisma.custodyEvent.createMany({
    data: [
      {
        shipmentId: shipment1.id,
        driverId: drivers[0].id,
        type: "PICKUP",
        location: "Franca, SP - CD Calçados",
        lat: HUBS.Franca.lat,
        lng: HUBS.Franca.lng,
        notes: "Carga conferida e selada",
      },
      {
        shipmentId: shipment1.id,
        driverId: drivers[0].id,
        type: "CHECKPOINT",
        location: "Ribeirão Preto, SP",
        lat: -21.1775,
        lng: -47.8103,
        notes: "Parada técnica - tudo OK",
      },
      {
        shipmentId: shipment3.id,
        driverId: drivers[2].id,
        type: "PICKUP",
        location: "Blumenau, SC - Polo Têxtil",
        lat: HUBS.ValeItajai.lat,
        lng: HUBS.ValeItajai.lng,
      },
      {
        shipmentId: shipment3.id,
        driverId: drivers[2].id,
        type: "HANDOFF",
        location: "Curitiba, PR",
        lat: -25.4284,
        lng: -49.2733,
        notes: "Troca de motorista - documentos validados",
      },
    ],
  });

  // ── Ocorrências (com classificação aplicada) ─────────────
  await prisma.incident.createMany({
    data: [
      {
        shipmentId: shipment3.id,
        driverId: drivers[2].id,
        description:
          "Forte chuva na BR-116 causando alagamento e desvio obrigatório",
        category: "WEATHER",
        severity: "HIGH",
        status: "OPEN",
        lat: -25.5,
        lng: -49.1,
      },
      {
        shipmentId: shipment2.id,
        driverId: drivers[1].id,
        description: "Pneu furado no eixo traseiro, troca em andamento",
        category: "MECHANICAL",
        severity: "MEDIUM",
        status: "IN_PROGRESS",
      },
      {
        shipmentId: shipment1.id,
        driverId: drivers[0].id,
        description: "Pequeno congestionamento no pedágio",
        category: "TRAFFIC",
        severity: "LOW",
        status: "RESOLVED",
        resolvedAt: new Date(now - 1 * HOUR),
      },
    ],
  });

  // ── Localizações simuladas (snapshot atual dos veículos) ─
  await prisma.location.createMany({
    data: [
      {
        vehicleId: vehicles[0].id,
        lat: -21.5,
        lng: -47.6,
        speed: 78,
        heading: 220,
      },
      {
        vehicleId: vehicles[1].id,
        lat: -22.8,
        lng: -45.9,
        speed: 82,
        heading: 240,
      },
      {
        vehicleId: vehicles[2].id,
        lat: -25.4284,
        lng: -49.2733,
        speed: 0,
        heading: 0,
      },
    ],
  });

  console.log("✅ Seed concluído!");
  console.log("👤 Usuários criados:");
  console.log("   admin@qryptaops.ai / demo123");
  console.log("   embarcador@franca.com / demo123");
  console.log("   joao@transportadora.com / demo123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
