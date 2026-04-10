// ─────────────────────────────────────────────
//  QryptaOps AI — Shared Types
// ─────────────────────────────────────────────

// ── Enums ──────────────────────────────────────────────────

export type UserRole = "ADMIN" | "SHIPPER" | "DRIVER" | "CARRIER";

export type CompanyType = "INDUSTRY" | "CARRIER";

export type ShipmentStatus =
  | "PENDING"
  | "IN_TRANSIT"
  | "DELAYED"
  | "DELIVERED"
  | "CANCELLED";

export type CustodyEventType =
  | "PICKUP"
  | "HANDOFF"
  | "DELIVERY"
  | "CHECKPOINT";

export type IncidentCategory =
  | "MECHANICAL"
  | "WEATHER"
  | "TRAFFIC"
  | "SECURITY"
  | "DOCUMENTATION"
  | "OTHER";

export type IncidentSeverity = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export type IncidentStatus = "OPEN" | "IN_PROGRESS" | "RESOLVED";

// ── Entities ───────────────────────────────────────────────

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  companyId?: string;
  company?: Company;
  createdAt: string;
}

export interface Company {
  id: string;
  name: string;
  cnpj: string;
  type: CompanyType;
  createdAt: string;
}

export interface Driver {
  id: string;
  name: string;
  cpf: string;
  phone: string;
  points: number;
  createdAt: string;
}

export interface Vehicle {
  id: string;
  plate: string;
  model: string;
  carrierId: string;
  driverId?: string;
  driver?: Driver;
}

export interface Shipment {
  id: string;
  code: string;
  status: ShipmentStatus;
  origin: string;
  destination: string;
  originLat: number;
  originLng: number;
  destLat: number;
  destLng: number;
  expectedEta: string;
  estimatedEta?: string;
  actualEta?: string;
  vehicleId?: string;
  vehicle?: Vehicle;
  shipperId: string;
  shipper?: User;
  companyId: string;
  company?: Company;
  custodyEvents?: CustodyEvent[];
  incidents?: Incident[];
  createdAt: string;
  updatedAt: string;
}

export interface CustodyEvent {
  id: string;
  shipmentId: string;
  driverId: string;
  driver?: Driver;
  type: CustodyEventType;
  location: string;
  lat: number;
  lng: number;
  signature?: string;
  notes?: string;
  createdAt: string;
}

export interface Incident {
  id: string;
  shipmentId: string;
  driverId: string;
  driver?: Driver;
  description: string;
  category: IncidentCategory;
  severity: IncidentSeverity;
  status: IncidentStatus;
  lat?: number;
  lng?: number;
  resolvedAt?: string;
  createdAt: string;
}

export interface Location {
  id: string;
  vehicleId: string;
  lat: number;
  lng: number;
  speed: number;
  heading: number;
  timestamp: string;
}

// ── API Payloads ───────────────────────────────────────────

export interface LoginPayload {
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface CreateShipmentPayload {
  origin: string;
  destination: string;
  originLat: number;
  originLng: number;
  destLat: number;
  destLng: number;
  expectedEta: string;
  vehicleId?: string;
}

export interface CreateIncidentPayload {
  shipmentId: string;
  description: string;
  lat?: number;
  lng?: number;
}

export interface CreateCustodyEventPayload {
  shipmentId: string;
  type: CustodyEventType;
  location: string;
  lat: number;
  lng: number;
  signature?: string;
  notes?: string;
}

export interface UpdateLocationPayload {
  vehicleId: string;
  lat: number;
  lng: number;
  speed: number;
  heading: number;
}

// ── WebSocket Events ──────────────────────────────────────

export interface WsLocationUpdate {
  vehicleId: string;
  shipmentId?: string;
  lat: number;
  lng: number;
  speed: number;
  heading: number;
  timestamp: string;
}

export interface WsShipmentUpdate {
  shipmentId: string;
  status: ShipmentStatus;
  estimatedEta?: string;
}

export interface WsIncidentAlert {
  incidentId: string;
  shipmentId: string;
  category: IncidentCategory;
  severity: IncidentSeverity;
  description: string;
}

// ── Dashboard KPIs ────────────────────────────────────────

export interface DashboardKPIs {
  totalShipments: number;
  inTransit: number;
  delayed: number;
  delivered: number;
  otifRate: number; // percentual On-Time In-Full
  openIncidents: number;
  activeVehicles: number;
}

// ── AI Classification ─────────────────────────────────────

export interface AIClassificationResult {
  category: IncidentCategory;
  severity: IncidentSeverity;
  confidence: number; // 0–1
  provider: "mock" | "openai";
}

// ── Maps / ETA ────────────────────────────────────────────

export interface ETAResult {
  estimatedSeconds: number;
  distanceMeters: number;
  estimatedArrival: string;
  provider: "mock" | "google";
}
