import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { LiveMap } from "@/components/LiveMap";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useEffect, useState } from "react";
import { getSocket } from "@/lib/socket";

export const Route = createFileRoute("/tracking")({
  component: TrackingPage,
});

function TrackingPage() {
  const { data } = useQuery({
    queryKey: ["snapshot"],
    queryFn: async () => (await api.get("/tracking/snapshot")).data,
  });

  const [vehicles, setVehicles] = useState<any[]>([]);
  useEffect(() => {
    if (data?.snapshot) setVehicles(data.snapshot);
  }, [data]);

  useEffect(() => {
    const s = getSocket();
    s.on("location:update", (msg: any) => {
      setVehicles((prev) =>
        prev.map((v) =>
          v.vehicleId === msg.vehicleId
            ? { ...v, lat: msg.lat, lng: msg.lng, speed: msg.speed }
            : v
        )
      );
    });
    return () => {
      s.off("location:update");
    };
  }, []);

  return (
    <div className="space-y-6 p-8">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Rastreamento</h1>
        <p className="text-muted-foreground">
          Posição em tempo real de {vehicles.length} veículo(s)
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Mapa Operacional</CardTitle>
        </CardHeader>
        <CardContent>
          <LiveMap vehicles={vehicles} height="650px" />
        </CardContent>
      </Card>
    </div>
  );
}
