import { createRootRoute, Outlet, useRouter, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Sidebar } from "@/components/Sidebar";
import { getSocket } from "@/lib/socket";

export const Route = createRootRoute({
  component: Root,
});

function Root() {
  const router = useRouter();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const qc = useQueryClient();

  const isLoginPage = pathname === "/login";
  const token = localStorage.getItem("qo_token");

  // Redireciona para login se não autenticado
  useEffect(() => {
    if (!isLoginPage && !token) {
      router.navigate({ to: "/login" });
    }
  }, [isLoginPage, token]);

  // Atualiza queries em tempo real via socket
  useEffect(() => {
    if (!token) return;
    const s = getSocket();

    const refresh = () => {
      qc.invalidateQueries({ queryKey: ["shipments"] });
      qc.invalidateQueries({ queryKey: ["shipment"] });
      qc.invalidateQueries({ queryKey: ["incidents"] });
      qc.invalidateQueries({ queryKey: ["incidents-recent"] });
      qc.invalidateQueries({ queryKey: ["kpis"] });
    };

    s.on("incident:alert", refresh);
    s.on("shipment:update", refresh);

    return () => {
      s.off("incident:alert", refresh);
      s.off("shipment:update", refresh);
    };
  }, [token]);

  if (isLoginPage) return <Outlet />;
  if (!token) return null;

  return (
    <div className="flex h-screen overflow-hidden bg-muted/30">
      <Sidebar />
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}
