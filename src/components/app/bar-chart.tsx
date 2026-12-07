import Link from "next/link";

/**
 * Barras horizontais (quantidade por categoria), renderizadas no servidor.
 * Specs: barra <= 24px (aqui 14px), ponta arredondada de 4px e base reta,
 * valor na ponta em cor de texto, tooltip por barra no hover/foco, legenda
 * quando há 2+ séries e tabela equivalente para leitura sem cor.
 *
 * Cores validadas (dataviz/validate_palette, modo claro): série 1 #257de0,
 * série 2 #f47230. O laranja fica abaixo de 3:1 contra o fundo — por isso os
 * valores vão sempre rotulados e há a visualização em tabela.
 */
export const SERIES_COLORS = ["#257de0", "#f47230"] as const;

export interface BarDatum {
  label: string;
  values: number[];
  href?: string;
}

export function BarChart({
  series,
  data,
  unit = "item(ns)",
  vazio = "Nenhum dado para os filtros escolhidos.",
}: {
  series: string[];
  data: BarDatum[];
  unit?: string;
  vazio?: string;
}) {
  if (data.length === 0) {
    return <p className="text-sm text-muted-foreground">{vazio}</p>;
  }
  const max = Math.max(1, ...data.flatMap((d) => d.values));

  return (
    <div className="flex flex-col gap-3">
      {series.length > 1 && (
        <ul className="flex flex-wrap gap-4 text-xs" aria-label="Legenda">
          {series.map((s, i) => (
            <li key={s} className="flex items-center gap-1.5">
              <span
                aria-hidden
                className="inline-block h-2.5 w-2.5 rounded-sm"
                style={{ backgroundColor: SERIES_COLORS[i] }}
              />
              {s}
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-col gap-2.5" role="img" aria-label="Gráfico de barras; a tabela abaixo traz os mesmos dados">
        {data.map((d) => {
          const nome = d.href ? (
            <Link href={d.href} className="hover:underline">
              {d.label}
            </Link>
          ) : (
            d.label
          );
          return (
            <div key={d.label} className="grid grid-cols-[minmax(0,12rem)_1fr] items-center gap-3">
              <span className="truncate text-xs text-muted-foreground" title={d.label}>
                {nome}
              </span>
              <div className="flex flex-col gap-0.5">
                {d.values.map((v, i) => (
                  <div
                    key={i}
                    tabIndex={0}
                    className="group relative flex items-center gap-1.5 py-0.5 outline-none"
                  >
                    <span
                      className="block h-3.5 rounded-r-[4px]"
                      style={{
                        width: `${(v / max) * 85}%`,
                        minWidth: v > 0 ? 3 : 0,
                        backgroundColor: SERIES_COLORS[i],
                      }}
                    />
                    <span className="text-xs font-semibold tabular-nums text-foreground">{v}</span>
                    <span
                      role="tooltip"
                      className="pointer-events-none absolute bottom-full left-0 z-10 mb-1 hidden whitespace-nowrap rounded-md border border-border bg-card px-2 py-1 text-xs shadow-md group-hover:block group-focus:block"
                    >
                      <span className="font-semibold">{d.label}</span>
                      {series.length > 1 && ` · ${series[i]}`}: {v} {unit}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <details className="text-xs">
        <summary className="cursor-pointer text-muted-foreground">Ver tabela</summary>
        <table className="mt-2 w-full border-collapse">
          <thead>
            <tr className="border-b border-border text-left text-muted-foreground">
              <th className="py-1 pr-3 font-medium">Categoria</th>
              {series.map((s) => (
                <th key={s} className="py-1 pr-3 text-right font-medium">
                  {s}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.label} className="border-b border-border/60">
                <td className="py-1 pr-3">{d.label}</td>
                {d.values.map((v, i) => (
                  <td key={i} className="py-1 pr-3 text-right tabular-nums">
                    {v}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
