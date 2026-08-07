import { priorityLevel, VIF_MAX } from "@/domain/scoring";

interface RiscoPoint {
  g: number | null;
  u: number | null;
}

/**
 * Matriz de calor Gravidade (linhas, 5 no topo) × Urgência (colunas).
 *
 * A cor da célula indica o pior cenário possível daquela combinação — isto é,
 * a faixa da pontuação total (GxUxT + VIF) assumindo Tendência e VIF máximos.
 * O número é a quantidade de riscos posicionados naquela célula.
 */
export function GutHeatmap({ riscos }: { riscos: RiscoPoint[] }) {
  const levels = [5, 4, 3, 2, 1];

  function countAt(g: number, u: number) {
    return riscos.filter((r) => r.g === g && r.u === u).length;
  }

  return (
    <div className="inline-block">
      <div className="flex">
        <div className="flex w-6 items-center justify-center">
          <span className="-rotate-90 text-[10px] font-medium text-muted-foreground">
            Gravidade
          </span>
        </div>
        <div>
          <div className="grid grid-cols-5 gap-1">
            {levels.map((g) =>
              [1, 2, 3, 4, 5].map((u) => {
                // Pior cenário da célula: Tendência = 5 e VIF máximo.
                const band = priorityLevel(g * u * 5 + VIF_MAX);
                const n = countAt(g, u);
                return (
                  <div
                    key={`${g}-${u}`}
                    title={`G=${g}, U=${u} — ${n} risco(s)`}
                    className="flex h-12 w-12 items-center justify-center rounded-sm text-sm font-semibold text-white"
                    style={{ backgroundColor: band.color, opacity: n === 0 ? 0.25 : 1 }}
                  >
                    {n > 0 ? n : ""}
                  </div>
                );
              })
            )}
          </div>
          <div className="mt-1 grid grid-cols-5 gap-1">
            {[1, 2, 3, 4, 5].map((u) => (
              <div key={u} className="w-12 text-center text-[10px] text-muted-foreground">
                {u}
              </div>
            ))}
          </div>
          <p className="mt-0.5 text-center text-[10px] text-muted-foreground">Urgência</p>
        </div>
      </div>
    </div>
  );
}
