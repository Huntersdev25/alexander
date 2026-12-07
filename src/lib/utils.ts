import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const brl = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export function formatBRL(value: number | null | undefined): string {
  return brl.format(value ?? 0);
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  // Datas puras (AAAA-MM-DD) não têm fuso: new Date() as leria como meia-noite
  // UTC e, no Brasil, mostraria o dia anterior.
  const soData = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (soData) return `${soData[3]}/${soData[2]}/${soData[1]}`;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("pt-BR");
}
