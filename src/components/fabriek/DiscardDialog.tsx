import { X } from "lucide-react";
import { useState } from "react";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogAction,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";

export function useDiscardDialog() {
  const [discard, setDiscard] = useState<(() => void) | null>(null);
  function confirm(dirty: boolean, close: () => void) {
    if (dirty) setDiscard(() => close);
    else close();
  }
  const dialog = (
    <AlertDialog
      open={!!discard}
      onOpenChange={(open) => {
        if (!open) setDiscard(null);
      }}
    >
      <AlertDialogContent className="w-[calc(100%-2rem)] max-w-sm rounded-lg">
        <AlertDialogCancel aria-label="Close" className="panel-close min-[900px]:hidden">
          <X />
        </AlertDialogCancel>
        <AlertDialogTitle className="mr-10">Discard unsaved changes?</AlertDialogTitle>
        <AlertDialogDescription>
          Your draft will be removed from this tab. This cannot be undone.
        </AlertDialogDescription>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep editing</AlertDialogCancel>
          <AlertDialogAction
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            onClick={() => discard?.()}
          >
            Discard
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
  return { confirm, dialog };
}
