import { usePromptInputAttachments } from "@/components/ai-elements/prompt-input";
import { Paperclip } from "lucide-react";
import { Plus, ListChecks, CircleHelp, FileSearch } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";

const starters = [
  [ListChecks, "Summarize progress", "Summarize progress so far."],
  [FileSearch, "Review changes", "Review the changes and flag anything that needs attention."],
  [CircleHelp, "Suggest next steps", "What should I do next?"],
] as const;

export function ComposerAdd({ draft, edit }: { draft: string; edit: (text: string) => void }) {
  const { openFileDialog } = usePromptInputAttachments();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Add to draft"
          title="Add to draft"
          className="ui-button composer-add"
        >
          <Plus className="size-4" aria-hidden />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" collisionPadding={8}>
        <DropdownMenuLabel className="text-xs text-muted-foreground">
          Add to draft
        </DropdownMenuLabel>
        <DropdownMenuItem onSelect={() => openFileDialog()}>
          <Paperclip className="size-4" aria-hidden />
          Add photos or files
        </DropdownMenuItem>
        {starters.map(([Icon, label, text]) => (
          <DropdownMenuItem
            key={label}
            onSelect={() => edit([draft, text].filter(Boolean).join("\n"))}
          >
            <Icon className="size-4" aria-hidden />
            {label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
