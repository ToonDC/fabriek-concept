import type { FileUIPart } from "ai";
import { FileText, X, Paperclip } from "lucide-react";
import {
  usePromptInputAttachments,
  PromptInputSubmit,
} from "@/components/ai-elements/prompt-input";
import {
  Dialog,
  DialogContent,
  DialogTrigger,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import type { ComponentProps } from "react";

export function FileStrip({
  files,
  remove,
}: {
  files: FileUIPart[];
  remove?: (index: number) => void;
}) {
  if (!files.length) return null;
  return (
    <ul
      aria-label="Attachments"
      className={
        remove
          ? "flex w-full min-w-0 items-center gap-2 overflow-x-auto py-1"
          : "grid w-full min-w-0 grid-cols-[repeat(auto-fill,minmax(min(100%,5rem),1fr))] gap-2 py-1"
      }
    >
      {files.map((file, i) => {
        const name = file.filename || "Attachment " + (i + 1);
        const image =
          file.url.startsWith("data:image/svg+xml;charset=utf-8,") ||
          /^image\/(png|jpe?g|gif|webp|avif|bmp)$/i.test(file.mediaType);
        return (
          <li key={i} className="relative shrink-0">
            {image ? (
              <Dialog>
                <DialogTrigger asChild>
                  <button
                    type="button"
                    aria-label={"Enlarge " + name}
                    className="block cursor-zoom-in overflow-hidden rounded-lg bg-card"
                  >
                    <img
                      alt={name}
                      src={file.url}
                      className="h-16 w-20 max-w-full object-contain"
                    />
                  </button>
                </DialogTrigger>
                <DialogContent className="flex h-[92dvh] w-[96vw] max-w-6xl flex-col gap-2 border-0 p-3">
                  <DialogTitle className="truncate py-2 pr-10 text-sm">{name}</DialogTitle>
                  <DialogDescription className="sr-only">Local image preview</DialogDescription>
                  <div className="flex min-h-0 flex-1 items-center justify-center">
                    <img
                      alt={name}
                      src={file.url}
                      className="max-w-full max-h-full object-contain"
                    />
                  </div>
                </DialogContent>
              </Dialog>
            ) : (
              <span
                title={name}
                className="flex h-16 max-w-44 items-center gap-1.5 rounded-lg bg-card px-2 text-xs text-foreground"
              >
                <FileText className="size-4 shrink-0 text-primary" />
                <span className="truncate">{name}</span>
              </span>
            )}
            {remove && (
              <button
                type="button"
                aria-label={"Remove " + name}
                onClick={() => remove(i)}
                className="absolute top-0 right-0 grid size-7 place-items-center rounded-full bg-foreground/80 text-background hover:bg-foreground"
              >
                <X className="size-4" />
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
export function DraftFiles() {
  const { files, remove } = usePromptInputAttachments();
  if (!files.length) return null;
  return (
    <div className="order-first w-full min-w-0 px-3 pt-1.5">
      <FileStrip files={files} remove={(index: number) => remove(files[index]!.id)} />
    </div>
  );
}
export function AttachButton() {
  const { openFileDialog } = usePromptInputAttachments();
  return (
    <button
      type="button"
      className="mr-auto px-1 text-primary"
      aria-label="Add photos or files"
      onClick={openFileDialog}
    >
      <Paperclip className="size-4" />
    </button>
  );
}
export function DraftSubmit({
  text,
  disabled,
  ...props
}: ComponentProps<typeof PromptInputSubmit> & { text: string }) {
  const { files } = usePromptInputAttachments();
  return <PromptInputSubmit disabled={disabled || (!text.trim() && !files.length)} {...props} />;
}
