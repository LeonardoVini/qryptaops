import { useRef, useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, Polyline } from "react-leaflet";
import L from "leaflet";

// Fix do ícone padrão do Leaflet quando carregado via Vite
const defaultIcon = new L.Icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const truckIcon = new L.DivIcon({
  className: "truck-marker",
  html: `<div style="background:#2563eb;color:white;border-radius:50%;width:32px;height:32px;display:flex;align-items:center;justify-content:center;font-size:18px;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.3)">🚛</div>`,
  iconSize: [32, 32],
  iconAnchor: [16, 16],
});

interface VehicleMarker {
  vehicleId: string;
  plate: string;
  driver?: string;
  shipmentCode?: string;
  lat: number;
  lng: number;
  speed: number;
}

interface LiveMapProps {
  vehicles: VehicleMarker[];
  origin?: { lat: number; lng: number; label: string };
  destination?: { lat: number; lng: number; label: string };
  height?: string;
}

export function LiveMap({
  vehicles,
  origin,
  destination,
  height = "500px",
}: LiveMapProps) {
  const center: [number, number] = [-22.5, -47.0];
  const mapRef = useRef<L.Map | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    // Limpa instância anterior se existir (StrictMode / HMR)
    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    const map = L.map(el).setView(center, 6);
    mapRef.current = map;

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);

    setMounted(true);

    return () => {
      map.remove();
      mapRef.current = null;
      setMounted(false);
    };
  }, []);

  // Atualiza markers quando props mudam
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mounted) return;

    // Remove markers antigos (exceto tile layer)
    map.eachLayer((layer) => {
      if (layer instanceof L.Marker || layer instanceof L.Polyline) {
        map.removeLayer(layer);
      }
    });

    if (origin) {
      L.marker([origin.lat, origin.lng], { icon: defaultIcon })
        .addTo(map)
        .bindPopup(`<strong>📦 Origem</strong><br/>${origin.label}`);
    }

    if (destination) {
      L.marker([destination.lat, destination.lng], { icon: defaultIcon })
        .addTo(map)
        .bindPopup(`<strong>🏁 Destino</strong><br/>${destination.label}`);
    }

    if (origin && destination) {
      L.polyline(
        [
          [origin.lat, origin.lng],
          [destination.lat, destination.lng],
        ],
        { color: "#2563eb", weight: 3, dashArray: "8 8" }
      ).addTo(map);
    }

    vehicles.forEach((v) => {
      let popupContent = `<strong>${v.plate}</strong>`;
      if (v.driver) popupContent += `<br/>Motorista: ${v.driver}`;
      if (v.shipmentCode) popupContent += `<br/>Frete: ${v.shipmentCode}`;
      popupContent += `<br/>Velocidade: ${v.speed.toFixed(0)} km/h`;

      L.marker([v.lat, v.lng], { icon: truckIcon })
        .addTo(map)
        .bindPopup(popupContent);
    });
  }, [mounted, vehicles, origin, destination]);

  return (
    <div
      ref={containerRef}
      style={{
        height,
        width: "100%",
        borderRadius: "0.5rem",
      }}
    />
  );
}
