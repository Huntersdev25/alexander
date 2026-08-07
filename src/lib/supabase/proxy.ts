import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/lib/types/database";
import { isMockMode } from "@/lib/mock/store";

/**
 * ACESSO ABERTO — nenhuma rota é protegida.
 *
 * O aplicativo não possui autenticação: qualquer visitante alcança o painel e
 * pode ler e alterar a matriz. Este proxy apenas mantém os cookies do Supabase
 * atualizados quando há backend configurado.
 */
export async function updateSession(request: NextRequest) {
  // Modo front-end: sem backend, nada a fazer.
  if (isMockMode) {
    return NextResponse.next({ request });
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Renova a sessão, se existir. Sem redirecionamento: nenhuma rota é privada.
  await supabase.auth.getUser();

  return response;
}
