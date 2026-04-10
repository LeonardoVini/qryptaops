import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  INCIDENT_CATEGORY_LABEL,
  INCIDENT_SEVERITY_LABEL,
} from "@qryptaops/shared";
import { Sparkles } from "lucide-react";
import { useState } from "react";

export const Route = createFileRoute("/incidents")({
  component: IncidentsPage,
});

function IncidentsPage() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["incidents"],
    queryFn: async () => (await api.get("/incidents")).data,
  });

  const [description, setDescription] = useState("");
  const [preview, setPreview] = useState<any>(null);

  const classifyMutation = useMutation({
    mutationFn: async (desc: string) =>
      (await api.post("/incidents/classify", { description: desc })).data,
    onSuccess: (data) => setPreview(data),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) =>
      (await api.patch(`/incidents/${id}`, { status })).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["incidents"] }),
  });

  return (
    <div className="space-y-6 p-8">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Ocorrências</h1>
        <p className="text-muted-foreground">
          Classificadas automaticamente por IA
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            Testar Classificação por IA
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Input
            placeholder='Ex.: "Pneu furado na BR-116, parado no acostamento"'
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <Button
            onClick={() => classifyMutation.mutate(description)}
            disabled={description.length < 5 || classifyMutation.isPending}
          >
            {classifyMutation.isPending ? "Classificando..." : "Classificar"}
          </Button>
          {preview && (
            <div className="rounded-md border bg-muted/40 p-4">
              <p className="text-sm">
                <strong>Categoria:</strong>{" "}
                <Badge>{INCIDENT_CATEGORY_LABEL[preview.category]}</Badge>
              </p>
              <p className="mt-2 text-sm">
                <strong>Severidade:</strong>{" "}
                <Badge variant="warning">
                  {INCIDENT_SEVERITY_LABEL[preview.severity]}
                </Badge>
              </p>
              <p className="mt-2 text-sm">
                <strong>Confiança:</strong>{" "}
                {(preview.confidence * 100).toFixed(0)}%
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Provider: {preview.provider}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Histórico de Ocorrências</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="divide-y">
            {data?.incidents?.map((inc: any) => (
              <div
                key={inc.id}
                className="flex items-start justify-between gap-4 py-4"
              >
                <div className="flex-1">
                  <div className="mb-1 flex items-center gap-2">
                    <Badge>{INCIDENT_CATEGORY_LABEL[inc.category]}</Badge>
                    <Badge
                      variant={
                        inc.severity === "CRITICAL" || inc.severity === "HIGH"
                          ? "destructive"
                          : "warning"
                      }
                    >
                      {INCIDENT_SEVERITY_LABEL[inc.severity]}
                    </Badge>
                    <Badge variant="outline">{inc.status}</Badge>
                  </div>
                  <p className="text-sm">{inc.description}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Frete {inc.shipment?.code} •{" "}
                    {new Date(inc.createdAt).toLocaleString("pt-BR")} •{" "}
                    {inc.driver?.name}
                  </p>
                </div>
                {inc.status !== "RESOLVED" && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      updateMutation.mutate({
                        id: inc.id,
                        status: "RESOLVED",
                      })
                    }
                  >
                    Resolver
                  </Button>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
