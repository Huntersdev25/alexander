"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  ListChecks,
  ShieldCheck,
  FolderInput,
  FileText,
  BarChart3,
  SlidersHorizontal,
  ChevronDown,
} from "lucide-react";
import { CADASTRO_MENU } from "@/lib/cadastro-menu";

const nav = [
  { href: "/app", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/app/cadastro", label: "Cadastro", icon: FolderInput, sub: CADASTRO_MENU },
  { href: "/app/itens", label: "Riscos e Oportunidades", icon: ListChecks },
  { href: "/app/relatorios", label: "Relatórios", icon: FileText },
  { href: "/app/graficos", label: "Gráficos", icon: BarChart3 },
];

export function Sidebar({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname();
  const items = isAdmin
    ? [
        ...nav,
        {
          href: "/app/parametros",
          label: "Parâmetros de Avaliação",
          icon: SlidersHorizontal,
        },
      ]
    : nav;

  return (
    <aside className="hidden w-64 shrink-0 border-r border-border bg-card md:flex md:flex-col">
      <div className="flex items-center gap-2 border-b border-border px-5 py-4 text-primary">
        <ShieldCheck className="h-6 w-6" />
        <span className="font-semibold leading-tight">Gestão de Riscos</span>
      </div>
      <nav className="flex flex-col gap-1 p-3">
        {items.map((item) => {
          const active =
            "exact" in item && item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href) ||
                // O detalhe do processo (matriz, revisões) pertence ao Cadastro.
                (item.href === "/app/cadastro" && pathname.startsWith("/app/processos"));
          const Icon = item.icon;
          const sub = "sub" in item ? item.sub : undefined;
          return (
            <div key={item.href} className="flex flex-col">
              <Link
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <Icon className="h-4 w-4" />
                <span className="flex-1">{item.label}</span>
                {sub && (
                  <ChevronDown
                    className={cn("h-3.5 w-3.5 transition-transform", !active && "-rotate-90")}
                  />
                )}
              </Link>
              {sub && active && (
                <div className="mt-1 ml-5 flex flex-col border-l border-border pl-2">
                  {sub.map((s) => {
                    const subActive =
                      pathname.startsWith(`/app/cadastro/${s.slug}`) ||
                      (s.slug === "processos" && pathname.startsWith("/app/processos"));
                    return (
                      <Link
                        key={s.slug}
                        href={`/app/cadastro/${s.slug}`}
                        className={cn(
                          "rounded-md px-2 py-1.5 text-xs transition-colors",
                          subActive
                            ? "font-semibold text-accent-foreground"
                            : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {s.label}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
