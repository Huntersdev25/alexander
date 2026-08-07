import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ShieldCheck, Gauge, FileCheck2, Calculator } from "lucide-react";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2 text-primary">
            <ShieldCheck className="h-6 w-6" />
            <span className="font-semibold">Auditoria de Riscos</span>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/app">
              <Button>Abrir painel</Button>
            </Link>
          </div>
        </div>
      </header>

      <section className="mx-auto flex max-w-3xl flex-1 flex-col items-center justify-center gap-6 px-6 py-20 text-center">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          Sua matriz de riscos pronta para a auditoria
        </h1>
        <p className="max-w-2xl text-lg text-muted-foreground">
          Transforme a planilha que ninguém atualiza em um sistema que calcula
          GUT e VIC automaticamente e gera evidências para auditoria — sem
          precisar de TI.
        </p>
        <div className="flex gap-3">
          <Link href="/app">
            <Button size="lg">Abrir painel</Button>
          </Link>
        </div>
      </section>

      <section className="border-t border-border bg-card">
        <div className="mx-auto grid max-w-5xl grid-cols-1 gap-8 px-6 py-12 sm:grid-cols-3">
          <Feature icon={<Calculator className="h-6 w-6" />} title="Cálculo automático">
            GUT (GxUxT) e VIC (VxIxC) com significância SIGN/NSIGN calculados em tempo real.
          </Feature>
          <Feature icon={<Gauge className="h-6 w-6" />} title="Mapa de calor">
            Priorize riscos por gravidade com dashboard executivo e indicador financeiro.
          </Feature>
          <Feature icon={<FileCheck2 className="h-6 w-6" />} title="Evidências em PDF">
            Relatório com controle de revisões e comparativo antes/depois do tratamento.
          </Feature>
        </div>
      </section>
    </main>
  );
}

function Feature({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="text-primary">{icon}</div>
      <h3 className="font-semibold">{title}</h3>
      <p className="text-sm text-muted-foreground">{children}</p>
    </div>
  );
}
