"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/shared/ui/button";
import { ios } from "@/shared/ui/ios";
import { Sheet } from "@/shared/ui/sheet";
import { stopSharing } from "../../actions/share";
import { formatDateFr } from "../format";
import { ShareForm } from "./share-form";

/** Name, start date, and the way out (under the choices). */
export function ShareSettings({ partnerName, startIso }: { partnerName: string; startIso: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [pending, startTransition] = useTransition();
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setConfirm(false);
          setOpen(true);
        }}
        className="flex min-h-14 w-full items-center gap-3 rounded-2xl bg-card p-4 text-left active:opacity-70"
      >
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">Prénom et date de début</span>
          <span className="block truncate text-[13px] text-muted-foreground">
            {partnerName}, depuis le {formatDateFr(startIso)}
          </span>
        </span>
        <span className="font-semibold text-primary">Modifier</span>
      </button>
      {open ? (
        <Sheet title="Partage" onClose={() => setOpen(false)}>
          <ShareForm partnerName={partnerName} startIso={startIso} submitLabel="Enregistrer" onSaved={() => setOpen(false)} />
          <div className="mt-4 space-y-2 border-t border-border pt-4">
            {confirm ? <p className={ios.hint}>Les cases cochées et les remboursements notés seront supprimés. Tes opérations restent intactes.</p> : null}
            <Button
              type="button"
              variant="destructive"
              size="lg"
              className="w-full"
              disabled={pending}
              onClick={() => {
                if (!confirm) return setConfirm(true);
                startTransition(async () => {
                  const result = await stopSharing();
                  if (result.ok) router.push("/finances/analyse");
                });
              }}
            >
              {confirm ? "Confirmer l'arrêt du partage" : "Arrêter le partage"}
            </Button>
          </div>
        </Sheet>
      ) : null}
    </>
  );
}
