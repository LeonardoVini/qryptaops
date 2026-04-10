import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SHIPMENT_STATUS_LABEL } from "@qryptaops/shared";
import { ChevronRight, Plus, X } from "lucide-react";

export const Route = createFileRoute("/shipments/")({
  component: ShipmentsPage,
});

const STATUS_VARIANT: Record<string, any> = {
  PENDING: "secondary",
  IN_TRANSIT: "default",
  DELAYED: "warning",
  DELIVERED: "success",
  CANCELLED: "destructive",
};

const LOCATIONS = [
  { label: "Franca, SP", lat: -20.5386, lng: -47.4006 },
  { label: "Campinas, SP", lat: -22.9099, lng: -47.0626 },
  { label: "São Paulo, SP", lat: -23.5505, lng: -46.6333 },
  { label: "Pouso Alegre, MG", lat: -22.105, lng: -45.0563 },
  { label: "Blumenau, SC", lat: -26.9077, lng: -49.0707 },
  { label: "Curitiba, PR", lat: -25.4284, lng: -49.2733 },
  { label: "Belo Horizonte, MG", lat: -19.9167, lng: -43.9345 },
  { label: "Rio de Janeiro, RJ", lat: -22.9068, lng: -43.1729 },
];

function ShipmentsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [originIdx, setOriginIdx] = useState(0);
  const [destIdx, setDestIdx] = useState(1);
  const [vehicleId, setVehicleId] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["shipments"],
    queryFn: async () => (await api.get("/shipments")).data,
  });

  const { data: vehiclesData } = useQuery({
    queryKey: ["vehicles"],
    queryFn: async () => (await api.get("/vehicles")).data,
    enabled: showForm,
  });

  const createMutation = useMutation({
    mutationFn: async (body: any) => (await api.post("/shipments", body)).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["shipments"] });
      setShowForm(false);
    },
  });

  const handleCreate = () => {
    const origin = LOCATIONS[originIdx];
    const dest = LOCATIONS[destIdx];
    const eta = new Date();
    eta.setHours(eta.getHours() + 6);

    createMutation.mutate({
      origin: origin.label,
      destination: dest.label,
      originLat: origin.lat,
      originLng: origin.lng,
      destLat: dest.lat,
      destLng: dest.lng,
      expectedEta: eta.toISOString(),
      vehicleId: vehicleId || undefined,
    });
  };

  return (
    <div className="space-y-6 p-8">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Fretes</h1>
          <p className="text-muted-foreground">
            Gestão de cargas e expedições
          </p>
        </div>
        <Button onClick={() => setShowForm(!showForm)}>
          {showForm ? <X className="mr-2 h-4 w-4" /> : <Plus className="mr-2 h-4 w-4" />}
          {showForm ? "Cancelar" : "Novo Frete"}
        </Button>
      </header>

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>Criar Novo Frete</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-sm font-medium">Origem</label>
                <select
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={originIdx}
                  onChange={(e) => setOriginIdx(Number(e.target.value))}
                >
                  {LOCATIONS.map((loc, i) => (
                    <option key={i} value={i}>{loc.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Destino</label>
                <select
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={destIdx}
                  onChange={(e) => setDestIdx(Number(e.target.value))}
                >
                  {LOCATIONS.map((loc, i) => (
                    <option key={i} value={i}>{loc.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Veículo</label>
                <select
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={vehicleId}
                  onChange={(e) => setVehicleId(e.target.value)}
                >
                  <option value="">Sem veículo</option>
                  {vehiclesData?.vehicles?.map((v: any) => (
                    <option key={v.id} value={v.id}>
                      {v.plate} — {v.driver?.name ?? "Sem motorista"}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-end">
                <Button
                  className="w-full"
                  onClick={handleCreate}
                  disabled={createMutation.isPending || originIdx === destIdx}
                >
                  {createMutation.isPending ? "Criando..." : "Criar Frete"}
                </Button>
              </div>
            </div>
            {createMutation.isError && (
              <p className="mt-2 text-sm text-destructive">
                Erro ao criar frete. Verifique se está logado com um usuário vinculado a uma empresa.
              </p>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Lista de Fretes</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading && (
            <p className="text-sm text-muted-foreground">Carregando...</p>
          )}
          {!isLoading && !data?.shipments?.length && (
            <p className="text-sm text-muted-foreground">
              Nenhum frete cadastrado. Clique em "Novo Frete" para começar.
            </p>
          )}
          <div className="divide-y">
            {data?.shipments?.map((s: any) => (
              <Link
                key={s.id}
                to="/shipments/$id"
                params={{ id: s.id }}
                className="flex items-center justify-between gap-4 py-4 hover:bg-muted/50 px-2 rounded-md"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-sm font-semibold">
                      {s.code}
                    </span>
                    <Badge variant={STATUS_VARIANT[s.status]}>
                      {SHIPMENT_STATUS_LABEL[s.status]}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {s.origin} → {s.destination}
                  </p>
                  {s.vehicle && (
                    <p className="text-xs text-muted-foreground">
                      🚛 {s.vehicle.plate} •{" "}
                      {s.vehicle.driver?.name ?? "Sem motorista"}
                    </p>
                  )}
                </div>
                <div className="text-right text-xs text-muted-foreground">
                  <p>ETA</p>
                  <p>
                    {new Date(
                      s.estimatedEta ?? s.expectedEta
                    ).toLocaleString("pt-BR")}
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </Link>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
