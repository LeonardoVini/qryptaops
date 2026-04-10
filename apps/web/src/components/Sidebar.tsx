import { Link, useRouter } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Truck,
  AlertTriangle,
  Map,
  Boxes,
  LogOut,
} from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/shipments", label: "Fretes", icon: Truck },
  { to: "/tracking", label: "Rastreamento", icon: Map },
  { to: "/incidents", label: "Ocorrências", icon: AlertTriangle },
];

export function Sidebar() {
  const router = useRouter();
  const user = (() => {
    try { return JSON.parse(localStorage.getItem("qo_user") ?? "{}"); } catch { return {}; }
  })();

  const logout = () => {
    localStorage.removeItem("qo_token");
    localStorage.removeItem("qo_user");
    router.navigate({ to: "/login" });
  };

  return (
    <aside className="flex h-screen w-64 flex-col border-r bg-card">
      <div className="flex items-center gap-2 border-b px-6 py-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Boxes className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-base font-bold tracking-tight">QryptaOps AI</h1>
          <p className="text-xs text-muted-foreground">Logística 4.0</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 p-4">
        {navItems.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            activeProps={{
              className: "bg-primary text-primary-foreground",
            }}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
              "hover:bg-accent hover:text-accent-foreground"
            )}
          >
            <Icon className="h-4 w-4" />
            {label}
          </Link>
        ))}
      </nav>

      <div className="border-t p-4 space-y-2">
        <p className="text-xs font-medium truncate">{user.name ?? "Usuário"}</p>
        <p className="text-xs text-muted-foreground truncate">{user.email}</p>
        <button
          onClick={logout}
          className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-xs text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sair
        </button>
        <p className="text-xs text-muted-foreground">v0.1.0 — MVP</p>
      </div>
    </aside>
  );
}
