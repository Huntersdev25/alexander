import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { STAGE_LABELS, type ReportFilters } from "@/lib/report";
import type { Area, Process } from "@/lib/types/database";

/** Filtros dos itens da matriz — usados em Relatórios e Gráficos (formulário GET). */
export function Filtros({
  f,
  areas,
  processos,
}: {
  f: ReportFilters;
  areas: Area[];
  processos: Process[];
}) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:grid-cols-5">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="flt_area">Área</Label>
        <Select id="flt_area" name="area" defaultValue={f.area}>
          <option value="">Todas</option>
          {areas.map((a) => (
            <option key={a.id} value={a.id}>
              {a.nome}
            </option>
          ))}
        </Select>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="flt_proc">Processo</Label>
        <Select id="flt_proc" name="processo" defaultValue={f.processo}>
          <option value="">Todos</option>
          {processos.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nome}
            </option>
          ))}
        </Select>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="flt_tipo">Tipo</Label>
        <Select id="flt_tipo" name="tipo" defaultValue={f.tipo}>
          <option value="">Riscos e oportunidades</option>
          <option value="RISCO">Somente riscos</option>
          <option value="OPORTUNIDADE">Somente oportunidades</option>
        </Select>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="flt_sig">Significância</Label>
        <Select id="flt_sig" name="significancia" defaultValue={f.significancia}>
          <option value="">Todas</option>
          <option value="SIGN">Significativos</option>
          <option value="NSIGN">Não significativos</option>
        </Select>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="flt_etapa">Etapa</Label>
        <Select id="flt_etapa" name="estagio" defaultValue={f.estagio}>
          <option value="">Todas</option>
          {Object.entries(STAGE_LABELS).map(([k, l]) => (
            <option key={k} value={k}>
              {l}
            </option>
          ))}
        </Select>
      </div>
    </div>
  );
}
