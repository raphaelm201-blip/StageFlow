import { redirect } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "./actions";

export default async function HomePage() {
  const supabase = await createClient();

  // Revalida aqui mesmo, sem confiar só no proxy.ts — ver
  // node_modules/next/dist/docs/.../server-actions.md: "Always verify
  // authentication and authorization inside each Server Function".
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("nome, perfil, ativo")
    .eq("id", user.id)
    .single();

  return (
    <div className="flex min-h-svh items-center justify-center bg-background p-6">
      <Card className="w-full max-w-md border-border shadow-lg">
        <CardHeader>
          <div className="mb-2 flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-lg bg-primary font-heading text-lg font-extrabold text-primary-foreground">
              SF
            </div>
            <div>
              <div className="font-heading text-lg font-bold leading-none">StageFlow</div>
              <div className="text-xs text-muted-foreground">Locação de Equipamentos</div>
            </div>
          </div>
          <CardTitle className="font-heading text-xl">Conectado</CardTitle>
          <CardDescription>
            Login e leitura do banco via Supabase funcionando ponta a ponta. As telas de
            Estoque, Orçamentos, Pedidos etc. ainda não existem — essa é a próxima etapa.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="rounded-lg border border-border bg-secondary/40 p-4 text-sm">
            <div className="flex justify-between py-1">
              <span className="text-muted-foreground">E-mail</span>
              <span className="font-mono">{user.email}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-muted-foreground">Nome</span>
              <span>{profile?.nome ?? "—"}</span>
            </div>
            <div className="flex items-center justify-between py-1">
              <span className="text-muted-foreground">Perfil</span>
              {profile ? (
                <Badge variant="outline" className="border-accent-foreground/30 text-accent-foreground">
                  {profile.perfil}
                </Badge>
              ) : (
                <span className="text-destructive">
                  sem registro em &quot;profiles&quot; — rode a migration e confira o trigger
                </span>
              )}
            </div>
          </div>
          <form action={signOut}>
            <Button type="submit" variant="outline" className="w-full">
              Sair
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
