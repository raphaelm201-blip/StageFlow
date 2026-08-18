import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Profile = {
  id: string;
  nome: string;
  perfil: "admin" | "separador";
  ativo: boolean;
};

/** Garante um usuário autenticado com profile ativo, ou redireciona para /login. */
export async function requireProfile(): Promise<Profile> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, nome, perfil, ativo")
    .eq("id", user.id)
    .single();

  if (!profile || !profile.ativo) {
    redirect("/login");
  }

  return profile as Profile;
}

/**
 * Garante perfil Administrador. Estoque, Clientes, Fornecedores, Orçamentos,
 * Financeiro e Compras são restritos a esse perfil — ver
 * docs/perfis-de-acesso.md na raiz do repositório.
 *
 * Isso é só a checagem de UI/fluxo. A garantia de verdade é o RLS no banco
 * (ver supabase/migrations/0001_init.sql) — mesmo que essa função tivesse um
 * bug, o Postgres ainda recusaria a escrita para quem não é admin.
 */
export async function requireAdmin(): Promise<Profile> {
  const profile = await requireProfile();
  if (profile.perfil !== "admin") {
    redirect("/?erro=acesso-restrito");
  }
  return profile;
}
