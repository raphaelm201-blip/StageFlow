import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ClientesView } from "./clientes-view";
import { NovoClienteDialog } from "./cliente-dialog";

export default async function ClientesPage() {
  await requireAdmin();
  const supabase = await createClient();

  const { data: clientes } = await supabase
    .from("clientes")
    .select("id, nome, documento, telefone, email, contato_nome")
    .order("nome");

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold">Clientes</h1>
          <p className="text-sm text-muted-foreground">Cadastro de locatários</p>
        </div>
        <NovoClienteDialog />
      </div>

      <ClientesView clientes={clientes ?? []} />
    </div>
  );
}
