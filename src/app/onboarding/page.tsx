"use client";

import { useActionState } from "react";
import { createOrgAction, type OnboardingState } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const initial: OnboardingState = {};

export default function OnboardingPage() {
  const [state, action, pending] = useActionState(createOrgAction, initial);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle>Configure sua organização</CardTitle>
          <CardDescription>
            Esses dados aparecem no cabeçalho dos relatórios de auditoria.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={action} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="nome">Nome da organização *</Label>
              <Input id="nome" name="nome" required />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="sgi">Sistema de Gestão (SGI)</Label>
                <Input id="sgi" name="sgi" placeholder="ISO 9001 / 14001 / 45001" />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="setor">Setor responsável</Label>
                <Input id="setor" name="setor" placeholder="Qualidade / SGI" />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="nomeUsuario">Seu nome (para assinaturas)</Label>
              <Input id="nomeUsuario" name="nomeUsuario" />
            </div>
            {state.error && <p className="text-sm text-destructive">{state.error}</p>}
            <Button type="submit" disabled={pending}>
              {pending ? "Criando..." : "Criar e continuar"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
