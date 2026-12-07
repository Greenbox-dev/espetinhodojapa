import { useState, useSyncExternalStore } from "react";
import { Download, Share, Smartphone } from "lucide-react";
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

const isAppleMobile = /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
  (/Macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const isAndroid = /Android/i.test(navigator.userAgent);

export default function InstallAppCard() {
  const { installed } = useSyncExternalStore(subscribeToInstall, getInstallState);
  const [showHelp, setShowHelp] = useState(false);

  if (installed) return null;

  const install = async () => {
    if (!isAppleMobile) {
      try {
        if (await promptForInstall()) return;
      } catch {
        // Offer the browser menu when the native confirmation is unavailable.
      }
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
        {isAppleMobile
          ? <><Share aria-hidden="true" /> Como instalar no iPhone ou iPad</>
          : <><Download aria-hidden="true" /> Instalar aplicativo</>}
      </Button>
      <Dialog open={showHelp} onOpenChange={setShowHelp}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{isAppleMobile ? "Instalar no iPhone ou iPad" : "Como instalar o aplicativo"}</DialogTitle>
            <DialogDescription>
              {isAppleMobile
                ? "No Safari, toque em Compartilhar, depois em Adicionar à Tela de Início e em Adicionar."
                : isAndroid
                  ? "Abra o site no Chrome e toque no menu ⋮ → Instalar app ou Adicionar à tela inicial."
                  : "No Chrome ou Edge, procure a opção de instalar este site na barra de endereço ou no menu."}
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
