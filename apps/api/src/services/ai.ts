// ─────────────────────────────────────────────
//  AI Service — Classificação de Ocorrências
//  Mock implementation com fallback para OpenAI
// ─────────────────────────────────────────────

import type {
  AIClassificationResult,
  IncidentCategory,
  IncidentSeverity,
} from "@qryptaops/shared";

interface AIProvider {
  classifyIncident(description: string): Promise<AIClassificationResult>;
}

// ── Implementação Mock ────────────────────────────────────
// Classifica ocorrências por palavras-chave em português.
// Quando você tiver chave da OpenAI, troque por OpenAIProvider.

class MockAIProvider implements AIProvider {
  private categoryKeywords: Record<IncidentCategory, string[]> = {
    MECHANICAL: [
      "pneu",
      "freio",
      "motor",
      "quebra",
      "avaria",
      "óleo",
      "bateria",
      "embreagem",
      "câmbio",
      "mecânico",
      "panne",
    ],
    WEATHER: [
      "chuva",
      "enchente",
      "neblina",
      "gelo",
      "temporal",
      "tempestade",
      "vendaval",
      "alagamento",
      "deslizamento",
      "granizo",
    ],
    TRAFFIC: [
      "acidente",
      "interdição",
      "congestionamento",
      "bloqueio",
      "trânsito",
      "obra",
      "desvio",
      "pedágio",
      "engarrafamento",
    ],
    SECURITY: [
      "roubo",
      "assalto",
      "furto",
      "sequestro",
      "abordagem",
      "suspeito",
      "violência",
      "arma",
      "tiroteio",
    ],
    DOCUMENTATION: [
      "nota",
      "fiscal",
      "documento",
      "cte",
      "manifesto",
      "danfe",
      "fiscalização",
      "guia",
      "blitz",
    ],
    OTHER: [],
  };

  private severityKeywords: Record<IncidentSeverity, string[]> = {
    CRITICAL: [
      "crítico",
      "urgente",
      "perigo",
      "sequestro",
      "roubo",
      "morte",
      "incêndio",
      "explosão",
    ],
    HIGH: ["grave", "alto", "sério", "imediato", "assalto", "acidente"],
    MEDIUM: ["médio", "moderado", "atraso", "desvio"],
    LOW: [],
  };

  async classifyIncident(
    description: string
  ): Promise<AIClassificationResult> {
    const text = description.toLowerCase();

    // Pontuação por categoria
    let bestCategory: IncidentCategory = "OTHER";
    let bestScore = 0;

    for (const [cat, keywords] of Object.entries(this.categoryKeywords) as [
      IncidentCategory,
      string[],
    ][]) {
      const score = keywords.reduce(
        (acc, kw) => (text.includes(kw) ? acc + 1 : acc),
        0
      );
      if (score > bestScore) {
        bestScore = score;
        bestCategory = cat;
      }
    }

    // Pontuação por severidade
    let bestSeverity: IncidentSeverity = "LOW";
    for (const [sev, keywords] of Object.entries(this.severityKeywords) as [
      IncidentSeverity,
      string[],
    ][]) {
      if (keywords.some((kw) => text.includes(kw))) {
        bestSeverity = sev;
        break;
      }
    }

    // Confiança proporcional ao número de matches encontrados
    const confidence = Math.min(0.5 + bestScore * 0.15, 0.95);

    // Simula latência de uma chamada real à API
    await new Promise((r) => setTimeout(r, 250));

    return {
      category: bestCategory,
      severity: bestSeverity,
      confidence,
      provider: "mock",
    };
  }
}

// ── OpenAI Provider (placeholder, ativar com OPENAI_API_KEY) ──
// class OpenAIProvider implements AIProvider {
//   async classifyIncident(description: string): Promise<AIClassificationResult> {
//     // TODO: chamar OpenAI Chat Completions com system prompt de classificação
//     throw new Error("Not implemented yet");
//   }
// }

// ── Factory ────────────────────────────────────────────────

export function createAIProvider(): AIProvider {
  const useMock = process.env.USE_MOCK_AI !== "false";
  if (useMock) return new MockAIProvider();
  // return new OpenAIProvider();
  return new MockAIProvider();
}

export const aiService = createAIProvider();
