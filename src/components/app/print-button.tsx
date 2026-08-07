"use client";

import { Button } from "@/components/ui/button";
import { Printer } from "lucide-react";

export function PrintButton() {
  return (
    <Button onClick={() => window.print()} size="sm" className="print:hidden">
      <Printer className="h-4 w-4" /> Imprimir / Salvar PDF
    </Button>
  );
}
