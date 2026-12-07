import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { ORIGEM_LABELS } from "@/domain/types";
import type { CadastroDef } from "@/lib/cadastro-defs";

export interface FieldOptions {
  [fieldName: string]: { id: string; label: string }[];
}

/** Campos de um cadastro, gerados a partir da sua definição. */
export function CadastroFields({
  def,
  values,
  options,
}: {
  def: CadastroDef;
  values?: Record<string, unknown>;
  options: FieldOptions;
}) {
  const v = (name: string) => {
    const x = values?.[name];
    return x === null || x === undefined ? "" : String(x);
  };

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {def.fields.map((f) => {
        const id = `f_${f.name}`;
        const label = (
          <Label htmlFor={id}>
            {f.label}
            {f.required && <span className="text-destructive"> *</span>}
          </Label>
        );
        const help = f.help && <p className="text-xs text-muted-foreground">{f.help}</p>;
        const wrap = (control: React.ReactNode) => (
          <div key={f.name} className={cn("flex flex-col gap-1.5", f.wide && "sm:col-span-2")}>
            {label}
            {control}
            {help}
          </div>
        );

        switch (f.kind) {
          case "textarea":
            return wrap(
              <Textarea id={id} name={f.name} required={f.required} defaultValue={v(f.name)} placeholder={f.placeholder} />
            );
          case "ref": {
            const opts = options[f.name] ?? [];
            return wrap(
              <>
                <Select id={id} name={f.name} required={f.required} defaultValue={v(f.name)}>
                  <option value="">Selecione…</option>
                  {opts.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
                </Select>
                {opts.length === 0 && (
                  <p className="text-xs text-destructive">
                    Nenhum registro disponível — cadastre-o primeiro.
                  </p>
                )}
              </>
            );
          }
          case "origem":
            return wrap(
              <div className="flex gap-4 pt-1" role="radiogroup" id={id}>
                {(["I", "E"] as const).map((o) => (
                  <label key={o} className="flex items-center gap-2 text-sm">
                    <input
                      type="radio"
                      name={f.name}
                      value={o}
                      required={f.required}
                      defaultChecked={v(f.name) === o}
                      className="h-4 w-4"
                    />
                    {o} – {ORIGEM_LABELS[o]}
                  </label>
                ))}
              </div>
            );
          case "simnao": {
            const sim = values?.[f.name] === true;
            return wrap(
              <div className="flex gap-4 pt-1" role="radiogroup" id={id}>
                <label className="flex items-center gap-2 text-sm">
                  <input type="radio" name={f.name} value="SIM" defaultChecked={sim} className="h-4 w-4" />
                  SIM
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input type="radio" name={f.name} value="NAO" defaultChecked={!sim} className="h-4 w-4" />
                  NÃO
                </label>
              </div>
            );
          }
          default:
            return wrap(
              <Input
                id={id}
                name={f.name}
                type={f.kind}
                required={f.required}
                defaultValue={v(f.name)}
                placeholder={f.placeholder}
              />
            );
        }
      })}
    </div>
  );
}

/** Faixa de mensagem (sucesso/erro) vinda da query string. */
export function Aviso({ ok, erro }: { ok?: string; erro?: string }) {
  if (!ok && !erro) return null;
  return (
    <p
      role={erro ? "alert" : "status"}
      className={cn(
        "rounded-md border p-3 text-sm",
        erro
          ? "border-destructive/40 bg-destructive/5 text-destructive"
          : "border-[#166534]/30 bg-[#dcfce7]/50 text-[#166534]"
      )}
    >
      {erro ?? ok}
    </p>
  );
}
