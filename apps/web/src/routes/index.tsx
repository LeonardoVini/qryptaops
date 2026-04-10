import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { KPICard } from "@/components/KPICard";
import { LiveMap } from "@/components/LiveMap";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Truck,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  Clock,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";
import { getSocket } from "@/lib/socket";

export const Route = createFileRoute("/")({
  component: DashboardPage,
});

function DashboardPage() {
  const { data: kpis } = useQuery({
    queryKey: ["kpis"],
    queryFn: async () => (await api.get("/shipments/kpis")).data,
  });

  const { data: snapshot } = useQuery({
    queryKey: ["snapshot"],
    queryFn: async () => (await api.get("/tracking/snapshot")).data,
  });

  const { data: incidentsData } = useQuery({
    queryKey: ["incidents-recent"],
    queryFn: async () =>
      (await api.get("/incidents?status=OPEN")).data,
  });

  // Real-time: atualizar marcadores quando chegar location:update
  const [vehicles, setVehicles] = useState<any[]>([]);
  useEffect(() => {
    if (snapshot?.snapshot) setVehicles(snapshot.snapshot);
  }, [snapshot]);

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
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Visão geral da operação em tempo real
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-6">
        <KPICard
          label="Fretes Totais"
          value={kpis?.totalShipments ?? 0}
          icon={Truck}
        />
        <KPICard
          label="Em Trânsito"
          value={kpis?.inTransit ?? 0}
          icon={Clock}
          variant="default"
        />
        <KPICard
          label="Atrasados"
          value={kpis?.delayed ?? 0}
          icon={AlertTriangle}
          variant="warning"
        />
        <KPICard
          label="Entregues"
          value={kpis?.delivered ?? 0}
          icon={CheckCircle2}
          variant="success"
        />
        <KPICard
          label="OTIF"
          value={`${kpis?.otifRate ?? 0}%`}
          icon={TrendingUp}
          trend="On-Time In-Full"
          variant="success"
        />
        <KPICard
          label="Veículos Ativos"
          value={kpis?.activeVehicles ?? 0}
          icon={Users}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>🗺️ Rastreamento ao vivo</CardTitle>
          </CardHeader>
          <CardContent>
            <LiveMap vehicles={vehicles} height="500px" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>⚠️ Ocorrências Abertas</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {incidentsData?.incidents?.length ? (
              incidentsData.incidents.slice(0, 5).map((inc: any) => (
                <div
                  key={inc.id}
                  className="rounded-md border p-3 text-sm"
                >
                  <div className="mb-1 flex items-center justify-between">
                    <Badge
                      variant={
                        inc.severity === "CRITICAL" || inc.severity === "HIGH"
                          ? "destructive"
                          : "warning"
                      }
                    >
                      {inc.category}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {new Date(inc.createdAt).toLocaleTimeString("pt-BR")}
                    </span>
                  </div>
                  <p className="text-foreground">{inc.description}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Frete {inc.shipment?.code}
                  </p>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">
                Nenhuma ocorrência aberta 🎉
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
