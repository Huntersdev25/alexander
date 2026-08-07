import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/lib/types/database";
import { isMockMode } from "@/lib/mock/store";
import { createMockClient } from "@/lib/mock/client";

type ServerClient = ReturnType<typeof createServerClient<Database>>;

/**
 * Cliente Supabase para Server Components, Server Actions e Route Handlers.
 * No Next.js 16 `cookies()` é assíncrono.
 * Em modo front-end (sem credenciais) retorna o cliente mock.
 */
export async function createClient(): Promise<ServerClient> {
  if (isMockMode) {
    return createMockClient() as unknown as ServerClient;
  }

  const cookieStore = await cookies();

  return createServerClient<Database>(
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
              cookieStore.set(name, value, options)
            );
          } catch {
            // setAll chamado de um Server Component — ignorado.
            // A renovação de sessão acontece no proxy.ts.
          }
        },
      },
    }
  );
}

/**
 * Cliente com service role (ignora RLS). Usar SOMENTE em rotas server-side
 * confiáveis, como o cron de notificações. Nunca em código exposto ao browser.
 */
export function createServiceClient() {
  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      cookies: { getAll: () => [], setAll: () => {} },
      auth: { persistSession: false, autoRefreshToken: false },
    }
  );
}
