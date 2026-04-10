import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CustodyTimeline } from "@/components/CustodyTimeline";
import { LiveMap } from "@/components/LiveMap";
import {
  SHIPMENT_STATUS_LABEL,
  INCIDENT_CATEGORY_LABEL,
  INCIDENT_SEVERITY_LABEL,
} from "@qryptaops/shared";

export const Route = createFileRoute("/shipments/$id")({
  component: ShipmentDetail,
});

function ShipmentDetail() {
  const { id } = Route.useParams();

  const { data, isLoading } = useQuery({
    queryKey: ["shipment", id],
    queryFn: async () => (await api.get(`/shipments/${id}`)).data,
  });

  if (isLoading || !data?.shipment) {
    return <div className="p-8">Carregando...</div>;
  }

  const s = data.shipment;
  const lastLoc = data.lastLocation;

  const vehicles = lastLoc
    ? [
        {
          vehicleId: s.vehicleId,
          plate: s.vehicle?.plate ?? "",
          driver: s.vehicle?.driver?.name,
          shipmentCode: s.code,
          lat: lastLoc.lat,
          lng: lastLoc.lng,
          speed: lastLoc.speed,
        },
      ]
    : [];

  return (
    <div className="space-y-6 p-8">
      <header>
        <div className="flex items-center gap-3">
          <h1 className="text-3xl font-bold tracking-tight">{s.code}</h1>
          <Badge>{SHIPMENT_STATUS_LABEL[s.status]}</Badge>
        </div>
        <p className="text-muted-foreground">
          {s.origin} → {s.destination}
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Rota</CardTitle>
          </CardHeader>
          <CardContent>
            <LiveMap
              vehicles={vehicles}
              origin={{
                lat: s.originLat,
                lng: s.originLng,
                label: s.origin,
              }}
              destination={{
                lat: s.destLat,
                lng: s.destLng,
                label: s.destination,
              }}
              height="450px"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Cadeia de Custódia</CardTitle>
          </CardHeader>
          <CardContent>
            <CustodyTimeline events={s.custodyEvents ?? []} />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Ocorrências</CardTitle>
        </CardHeader>
        <CardContent>
          {s.incidents?.length ? (
            <div className="space-y-3">
              {s.incidents.map((inc: any) => (
                <div key={inc.id} className="rounded-md border p-4">
                  <div className="mb-2 flex items-center gap-2">
                    <Badge
                      variant={
                        inc.severity === "CRITICAL" || inc.severity === "HIGH"
                          ? "destructive"
                          : "warning"
                      }
                    >
                      {INCIDENT_CATEGORY_LABEL[inc.category]}
                    </Badge>
                    <Badge variant="outline">
                      {INCIDENT_SEVERITY_LABEL[inc.severity]}
                    </Badge>
                    <span className="ml-auto text-xs text-muted-foreground">
                      {new Date(inc.createdAt).toLocaleString("pt-BR")}
                    </span>
                  </div>
                  <p className="text-sm">{inc.description}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Nenhuma ocorrência registrada.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
