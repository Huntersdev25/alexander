"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ORIGEM_LABELS } from "@/domain/types";
import { getCadastroDef, type CadastroSlug } from "@/lib/cadastro-defs";
import { quickCreate } from "@/app/app/cadastro/actions";
import { Plus } from "lucide-react";

const NOVO = "__novo__";

export interface Option {
  id: string;
  label: string;
}

/**
 * Lista suspensa alimentada pelo módulo Cadastro, com a opção "Novo Cadastro":
 * abre um quadro para incluir o registro sem sair do formulário da matriz e o
 * seleciona em seguida.
 *
 * Os campos do quadro NÃO têm `name`, para não serem enviados junto com o
 * formulário da matriz — o valor enviado é só o id escolhido (input oculto).
 */
export function CatalogSelect({
  id,
  name,
  label,
  value,
  onChange,
  options,
  slug,
  parent,
  disabledHint,
  onCreated,
  required,
}: {
  id: string;
  name: string;
  label: string;
  value: string;
  onChange: (id: string) => void;
  options: Option[];
  /** Cadastro onde o "Novo Cadastro" grava. */
  slug: CadastroSlug;
  /** Vínculo obrigatório do novo registro (ex.: { parte_id }). */
  parent?: Record<string, string>;
  /** Quando informado, a lista fica bloqueada mostrando esta dica. */
  disabledHint?: string;
  onCreated: (row: Record<string, unknown> & { id: string }) => void;
  required?: boolean;
}) {
  const def = getCadastroDef(slug)!;
  const campos = def.fields.filter((f) => f.kind !== "ref");
  const [aberto, setAberto] = useState(false);
  const [vals, setVals] = useState<Record<string, string>>({});
  const [erro, setErro] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const bloqueado = Boolean(disabledHint);

  function salvar() {
    setErro(null);
    start(async () => {
      const res = await quickCreate(slug, { ...vals, ...parent });
      if (!res.ok) {
        setErro(res.error);
        return;
      }
      onCreated(res.row);
      onChange(res.row.id);
      setVals({});
      setAberto(false);
    });
  }

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>
        {label}
        {required && <span className="text-destructive"> *</span>}
      </Label>
      <input type="hidden" name={name} value={value} />
      <Select
        id={id}
        value={aberto ? NOVO : value}
        disabled={bloqueado}
        onChange={(e) => {
          if (e.target.value === NOVO) {
            setAberto(true);
            return;
          }
          setAberto(false);
          onChange(e.target.value);
        }}
      >
        <option value="">{bloqueado ? disabledHint : "Selecione…"}</option>
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
        <option value={NOVO}>+ Novo cadastro…</option>
      </Select>

      {aberto && (
        <div
          role="group"
          aria-label={`Novo cadastro — ${def.label}`}
          className="flex flex-col gap-3 rounded-md border border-primary/40 bg-accent/40 p-3"
        >
          <p className="text-xs font-semibold text-accent-foreground">{def.titulo}</p>
          {campos.map((f) => {
            const fid = `${id}_novo_${f.name}`;
            const set = (v: string) => setVals((p) => ({ ...p, [f.name]: v }));
            return (
              <div key={f.name} className="flex flex-col gap-1">
                <Label htmlFor={fid} className="text-xs">
                  {f.label}
                  {f.required && <span className="text-destructive"> *</span>}
                </Label>
                {f.kind === "textarea" ? (
                  <Textarea
                    id={fid}
                    value={vals[f.name] ?? ""}
                    onChange={(e) => set(e.target.value)}
                    placeholder={f.placeholder}
                    className="min-h-[60px]"
                  />
                ) : f.kind === "origem" ? (
                  <div className="flex gap-4" role="radiogroup" id={fid}>
                    {(["I", "E"] as const).map((o) => (
                      <label key={o} className="flex items-center gap-2 text-sm">
                        <input
                          type="radio"
                          checked={vals[f.name] === o}
                          onChange={() => set(o)}
                          className="h-4 w-4"
                        />
                        {o} – {ORIGEM_LABELS[o]}
                      </label>
                    ))}
                  </div>
                ) : f.kind === "simnao" ? (
                  <div className="flex gap-4" role="radiogroup" id={fid}>
                    {["SIM", "NAO"].map((o) => (
                      <label key={o} className="flex items-center gap-2 text-sm">
                        <input
                          type="radio"
                          checked={(vals[f.name] ?? "NAO") === o}
                          onChange={() => set(o)}
                          className="h-4 w-4"
                        />
                        {o === "SIM" ? "SIM" : "NÃO"}
                      </label>
                    ))}
                  </div>
                ) : (
                  <Input
                    id={fid}
                    type={f.kind === "date" || f.kind === "email" || f.kind === "tel" ? f.kind : "text"}
                    value={vals[f.name] ?? ""}
                    onChange={(e) => set(e.target.value)}
                    placeholder={f.placeholder}
                  />
                )}
              </div>
            );
          })}
          {erro && (
            <p role="alert" className="text-xs text-destructive">
              {erro}
            </p>
          )}
          <div className="flex gap-2">
            <Button type="button" size="sm" onClick={salvar} disabled={pending}>
              <Plus className="h-3.5 w-3.5" /> {pending ? "Salvando…" : "Salvar cadastro"}
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setAberto(false)}>
              Cancelar
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
