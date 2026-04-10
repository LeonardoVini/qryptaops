// ─────────────────────────────────────────────
//  Maps Service — ETA / Distância
//  Mock baseado em fórmula de Haversine.
//  Quando houver chave Google Routes, troque o provider.
// ─────────────────────────────────────────────

import type { ETAResult } from "@qryptaops/shared";

interface MapsProvider {
  computeETA(
    originLat: number,
    originLng: number,
    destLat: number,
    destLng: number
  ): Promise<ETAResult>;
}

// Velocidade média assumida para fretes de média/longa distância (km/h)
const AVG_SPEED_KMH = 65;

function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000; // raio da Terra em metros
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

class MockMapsProvider implements MapsProvider {
  async computeETA(
    originLat: number,
    originLng: number,
    destLat: number,
    destLng: number
  ): Promise<ETAResult> {
    const distanceMeters = haversineMeters(
      originLat,
      originLng,
      destLat,
      destLng
    );

    // Estradas reais raramente são linhas retas — adicionamos 25% de overhead.
    const adjustedMeters = distanceMeters * 1.25;
    const adjustedKm = adjustedMeters / 1000;
    const hours = adjustedKm / AVG_SPEED_KMH;
    const seconds = Math.round(hours * 3600);

    const arrival = new Date(Date.now() + seconds * 1000);

    return {
      estimatedSeconds: seconds,
      distanceMeters: Math.round(adjustedMeters),
      estimatedArrival: arrival.toISOString(),
      provider: "mock",
    };
  }
}

// ── Google Routes Provider (placeholder) ──
// class GoogleRoutesProvider implements MapsProvider { ... }

export function createMapsProvider(): MapsProvider {
  const useMock = process.env.USE_MOCK_MAPS !== "false";
  if (useMock) return new MockMapsProvider();
  return new MockMapsProvider();
}

export const mapsService = createMapsProvider();
