// ─────────────────────────────────────────────
//  QryptaOps AI — Shared Constants
// ─────────────────────────────────────────────

export const SHIPMENT_STATUS_LABEL: Record<string, string> = {
  PENDING: "Aguardando",
  IN_TRANSIT: "Em Trânsito",
  DELAYED: "Atrasado",
  DELIVERED: "Entregue",
  CANCELLED: "Cancelado",
};

export const INCIDENT_CATEGORY_LABEL: Record<string, string> = {
  MECHANICAL: "Mecânico",
  WEATHER: "Clima",
  TRAFFIC: "Trânsito",
  SECURITY: "Segurança",
  DOCUMENTATION: "Documentação",
  OTHER: "Outro",
};

export const INCIDENT_SEVERITY_LABEL: Record<string, string> = {
  LOW: "Baixo",
  MEDIUM: "Médio",
  HIGH: "Alto",
  CRITICAL: "Crítico",
};

export const CUSTODY_EVENT_LABEL: Record<string, string> = {
  PICKUP: "Coleta",
  HANDOFF: "Troca de Motorista",
  DELIVERY: "Entrega",
  CHECKPOINT: "Checkpoint",
};

export const WS_EVENTS = {
  LOCATION_UPDATE: "location:update",
  SHIPMENT_UPDATE: "shipment:update",
  INCIDENT_ALERT: "incident:alert",
  JOIN_SHIPMENT: "shipment:join",
  LEAVE_SHIPMENT: "shipment:leave",
} as const;
