import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { api } from "@/lib/api";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Boxes } from "lucide-react";

export const Route = createFileRoute("/login")({
  component: LoginPage,
});

function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("admin@qryptaops.ai");
  const [password, setPassword] = useState("demo123");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { data } = await api.post("/auth/login", { email, password });
      localStorage.setItem("qo_token", data.token);
      localStorage.setItem("qo_user", JSON.stringify(data.user));
      router.navigate({ to: "/" });
    } catch {
      setError("Email ou senha incorretos.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-screen items-center justify-center bg-muted/30">
      <div className="w-full max-w-sm space-y-6">
        <div className="flex flex-col items-center gap-2">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Boxes className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">QryptaOps AI</h1>
          <p className="text-sm text-muted-foreground">Logística 4.0</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4 rounded-xl border bg-card p-6 shadow-sm">
          <div className="space-y-2">
            <label className="text-sm font-medium">Email</label>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Senha</label>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Entrando..." : "Entrar"}
          </Button>
        </form>

        <div className="space-y-2 rounded-xl border bg-card p-4 shadow-sm">
          <p className="text-center text-xs font-medium text-muted-foreground uppercase tracking-wider">Acesso rápido</p>
          <div className="grid gap-2">
            <Button variant="outline" className="w-full justify-start text-sm" onClick={() => { setEmail("embarcador@franca.com"); setPassword("demo123"); }}>
              🏭 Embarcador — Maria Souza
            </Button>
            <Button variant="outline" className="w-full justify-start text-sm" onClick={() => { setEmail("joao@transportadora.com"); setPassword("demo123"); }}>
              🚛 Transportadora — João Mendes
            </Button>
            <Button variant="outline" className="w-full justify-start text-sm" onClick={() => { setEmail("admin@qryptaops.ai"); setPassword("demo123"); }}>
              ⚙️ Admin — QryptaOps
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
