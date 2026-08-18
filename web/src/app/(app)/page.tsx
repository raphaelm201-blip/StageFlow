import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardPage() {
  const profile = await requireProfile();

  if (profile.perfil !== "admin") {
    return (
      <div className="flex max-w-md flex-col gap-2">
        <h1 className="font-heading text-2xl font-bold">Olá, {profile.nome}</h1>
        <p className="text-sm text-muted-foreground">
          Seu perfil é <span className="font-medium text-foreground">Separador de Materiais</span>.
          Nesta versão ainda só existem as telas de Estoque e Clientes, e as duas são restritas ao
          perfil Administrador — a tela de Separação de Materiais (a que você usaria no dia a dia)
          ainda não foi construída.
        </p>
      </div>
    );
  }

  const supabase = await createClient();
  const [{ count: totalEquip }, { count: totalDisponivel }, { count: totalClientes }] = await Promise.all([
    supabase.from("equipamentos").select("*", { count: "exact", head: true }),
    supabase.from("equipamentos").select("*", { count: "exact", head: true }).eq("status", "disponivel"),
    supabase.from("clientes").select("*", { count: "exact", head: true }),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-heading text-2xl font-bold">Painel geral</h1>
        <p className="text-sm text-muted-foreground">Olá, {profile.nome}.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Equipamentos
            </CardTitle>
          </CardHeader>
          <CardContent className="font-heading text-3xl font-bold">{totalEquip ?? 0}</CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Disponíveis
            </CardTitle>
          </CardHeader>
          <CardContent className="font-heading text-3xl font-bold text-ok">{totalDisponivel ?? 0}</CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Clientes
            </CardTitle>
          </CardHeader>
          <CardContent className="font-heading text-3xl font-bold">{totalClientes ?? 0}</CardContent>
        </Card>
      </div>
    </div>
  );
}
