import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Download } from "lucide-react";
import { toast } from "sonner";

export type ExportOption = { label: string; run: () => Promise<void> } | { separator: string };

export function ExportMenu({ options, label = "Exportar" }: { options: ExportOption[]; label?: string }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline"><Download className="mr-2 h-4 w-4" />{label}</Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {options.map((o, i) => "separator" in o ? (
          <div key={i}>{i > 0 && <DropdownMenuSeparator />}<DropdownMenuLabel>{o.separator}</DropdownMenuLabel></div>
        ) : (
          <DropdownMenuItem key={i} onSelect={() => { o.run().catch((e) => toast.error(`No se pudo exportar: ${e?.message ?? e}`)); }}>
            {o.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
