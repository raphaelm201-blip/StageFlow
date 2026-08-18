import { createBrowserClient } from "@supabase/ssr";

/**
 * Client Supabase para uso em Client Components ("use client").
 * Chame createClient() de novo a cada uso — é barato, o SDK reaproveita
 * a conexão internamente.
 */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
