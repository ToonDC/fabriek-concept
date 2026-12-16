import { toast } from "sonner";
import { useFabriek } from "@/lib/fabriek/store";
import { externalItems } from "@/lib/fabriek/external";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { SnoozeControl } from "./SnoozeControl";

export function WorkerPrompt() {
  const { selectedWorker, closeWorker, dismiss, sim } = useFabriek();
  const worker = externalItems.find((item) => item.id === selectedWorker);
  if (!worker) return null;
  const finish = (message: string) => {
    dismiss(worker.id);
    closeWorker();
    toast(message, { description: "Simulated in this session." });
  };
  return (
    <Dialog
      open
      onOpenChange={(v) => {
        if (!v) closeWorker();
      }}
    >
      <DialogContent className="worker">
        <p className="text-xs text-muted-foreground">
          herdr · {worker.context} · {worker.ref}
        </p>
        <DialogTitle>{worker.title}</DialogTitle>
        <DialogDescription>{worker.body}</DialogDescription>
        <p className="text-xs text-muted-foreground">
          This is a sample worker. No commands will run.
        </p>
        <div className="mobile-actions flex flex-wrap items-center justify-end gap-2">
          <SnoozeControl id={worker.id} title={worker.title} />
          {worker.kind === "herdr-blocked" ? (
            <>
              <Button
                size="sm"
                disabled={sim === "disconnected"}
                variant="outline"
                onClick={() => finish("Permission declined")}
              >
                Decline
              </Button>
              <Button
                size="sm"
                disabled={sim === "disconnected"}
                onClick={() => finish("Worker can continue")}
              >
                Allow once
              </Button>
            </>
          ) : (
            <Button size="sm" onClick={() => finish("Worker update checked")}>
              Mark as checked
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
