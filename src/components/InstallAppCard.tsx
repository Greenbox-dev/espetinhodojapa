import { useState, useSyncExternalStore } from "react";
import { Download, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getInstallState, promptForInstall, subscribeToInstall } from "@/lib/pwa";

export default function InstallAppCard() {
  const { installed } = useSyncExternalStore(subscribeToInstall, getInstallState);
  const [showHelp, setShowHelp] = useState(false);

  if (installed) return null;

  const install = async () => {
    try {
      if (await promptForInstall()) return;
    } catch {
      // Manual instructions remain available if the browser rejects the prompt.
    }
    setShowHelp(true);
  };

  return (
    <Card className="mt-4 flex flex-wrap items-center gap-3 border-primary/20 bg-accent/35 p-4">
      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent text-primary">
        <Smartphone size={20} aria-hidden="true" />
      </span>
      <div className="min-w-0 basis-40 flex-1">
        <h2 className="text-base font-semibold">Espetinho na tela inicial</h2>
        <p className="text-sm text-muted-foreground">Abra o cardápio e acompanhe seus pedidos pelo ícone do app.</p>
      </div>
      <Button type="button" className="h-10 w-full sm:w-auto" onClick={install}>
        <Download aria-hidden="true" /> Instalar aplicativo
      </Button>
      <Dialog open={showHelp} onOpenChange={setShowHelp}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Como instalar o aplicativo</DialogTitle>
            <DialogDescription>Abra o site no navegador do seu aparelho e siga a opção abaixo.</DialogDescription>
          </DialogHeader>
          <dl className="space-y-3 text-sm">
            <div><dt className="font-semibold">iPhone ou iPad</dt><dd>No Safari, toque em Compartilhar e depois em Adicionar à Tela de Início.</dd></div>
            <div><dt className="font-semibold">Android</dt><dd>No Chrome, abra o menu ⋮ e escolha Instalar app ou Adicionar à tela inicial.</dd></div>
            <div><dt className="font-semibold">Computador</dt><dd>No Chrome ou Edge, procure a opção de instalar este site na barra de endereço ou no menu.</dd></div>
          </dl>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
