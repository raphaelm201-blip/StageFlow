import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * Client Supabase para uso em Server Components, Server Actions e Route
 * Handlers. Precisa ser recriado por requisição (por isso é uma função
 * async, não uma instância exportada) porque lê os cookies daquela
 * requisição específica.
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Chamado a partir de um Server Component (não de uma Server
            // Action/Route Handler) — não é possível escrever cookies aqui.
            // Sem problema: o proxy.ts na raiz já cuida de renovar a sessão
            // a cada navegação.
          }
        },
      },
    },
  );
}
