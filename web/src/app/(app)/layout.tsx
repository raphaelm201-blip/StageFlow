import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { NavLink } from "@/components/nav-link";
import { requireProfile } from "@/lib/auth";
import { signOut } from "@/app/actions";

// Só entram aqui as seções que já existem. Conforme os outros módulos da
// POC forem reescritos (Fornecedores, Orçamentos, Pedidos...), acrescente
// a rota aqui — evitar item de menu para tela que não existe ainda.
const NAV = [
  { href: "/", label: "Painel" },
  { href: "/estoque", label: "Estoque" },
  { href: "/clientes", label: "Clientes" },
  { href: "/orcamentos", label: "Orçamentos" },
];

export default async function AppLayout({ children }: { children: ReactNode }) {
  const profile = await requireProfile();

  return (
    <div className="grid min-h-svh md:grid-cols-[248px_1fr]">
      <aside className="hidden flex-col border-r border-sidebar-border bg-sidebar p-6 md:sticky md:top-0 md:flex md:h-svh">
        <div className="mb-8 flex items-center gap-3 px-1">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary font-heading text-base font-extrabold text-sidebar-primary-foreground">
            SF
          </div>
          <div>
            <div className="font-heading text-base font-bold leading-none text-sidebar-foreground">
              StageFlow
            </div>
            <div className="mt-0.5 text-[10px] uppercase tracking-wider text-muted-foreground">
              Locação de Equipamentos
            </div>
          </div>
        </div>

        <nav className="flex flex-col gap-1">
          {NAV.map((item) => (
            <NavLink key={item.href} href={item.href}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto border-t border-sidebar-border pt-4">
          <div className="mb-3 flex items-center gap-2 px-1">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-sidebar-primary text-xs font-bold text-sidebar-primary-foreground">
              {profile.nome.slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-sidebar-foreground">{profile.nome}</div>
              <div className="text-[10px] capitalize text-muted-foreground">{profile.perfil}</div>
            </div>
          </div>
          <form action={signOut}>
            <Button type="submit" variant="ghost" size="sm" className="w-full justify-center">
              Sair
            </Button>
          </form>
        </div>
      </aside>

      <main className="min-w-0 p-6 md:p-10">{children}</main>
    </div>
  );
}
