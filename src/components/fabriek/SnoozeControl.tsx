import { useIsMobile } from "@/hooks/use-mobile";
import {
  Dialog,
  DialogContent,
  DialogTrigger,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from "@/components/ui/dialog";
const modes = [
  ["hour", "For one hour"],
  ["tomorrow", "Until tomorrow at 9 AM"],
  ["change", "Until status changes"],
] as const;
import { AlarmClock, FlaskConical } from "lucide-react";
import { toast } from "sonner";
import { useFabriek } from "@/lib/fabriek/store";
import { type PRUpdate } from "@/lib/fabriek/project-prs";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function SnoozeControl({
  id,
  title,
  compact = false,
  onSnoozed,
}: {
  id: string;
  title: string;
  compact?: boolean;
  onSnoozed?: (id: string) => void;
}) {
  const { snooze, isSnoozed, wake } = useFabriek();
  const mobile = useIsMobile();
  function choose([mode, label]: (typeof modes)[number]) {
    snooze(id, mode);
    if (mobile) {
      onSnoozed?.(id);
      return;
    }
    toast("Snoozed", { description: label, action: { label: "Undo", onClick: () => wake(id) } });
  }
  if (isSnoozed(id))
    return (
      <Button size="sm" variant="outline" onClick={() => wake(id)}>
        Bring back now
      </Button>
    );
  if (mobile)
    return (
      <Dialog>
        <DialogTrigger
          className="flex items-center gap-1 min-h-11 text-xs"
          aria-label={`Snooze ${title}`}
        >
          <AlarmClock size={16} /> Snooze
        </DialogTrigger>
        <DialogContent aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>Snooze</DialogTitle>
          </DialogHeader>
          <p className="p-4 text-sm">{title}</p>
          <div className="mobile-list mx-4">
            {modes.map((option) => (
              <DialogClose
                className="block p-4 w-full text-left text-sm"
                key={option[0]}
                onClick={() => choose(option)}
              >
                {option[1]}
              </DialogClose>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    );
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="px-2 text-muted-foreground"
          aria-label={`Snooze ${title}`}
          title="Snooze"
        >
          <AlarmClock />
          {!compact && "Snooze"}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {modes.map((option) => (
          <DropdownMenuItem key={option[0]} onSelect={() => choose(option)}>
            {option[1]}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function SampleUpdate({ id }: { id: string }) {
  const mobile = useIsMobile();
  const { prs, simulateUpdate } = useFabriek();
  const pr = prs.find((p) => p.id === id);
  function update(event?: PRUpdate) {
    simulateUpdate(id, event);
    toast("Sample update received");
  }
  if (pr && mobile)
    return (
      <Dialog>
        <DialogTrigger className="min-h-11 flex items-center gap-1 text-xs">
          <FlaskConical size={15} />
          Simulate update
        </DialogTrigger>
        <DialogContent aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>Simulate update</DialogTitle>
          </DialogHeader>
          <div className="mobile-list m-4">
            {(
              [
                ["comment", "New comment"],
                ["failed", "CI failed"],
                ["passed", "CI passed"],
                ["review", "Review arrived"],
              ] as const
            ).map(
              ([event, label]) =>
                event !== pr.ci.toLowerCase() && (
                  <DialogClose
                    key={event}
                    className="w-full text-left block p-4"
                    onClick={() => update(event)}
                  >
                    {label}
                  </DialogClose>
                ),
            )}
          </div>
        </DialogContent>
      </Dialog>
    );
  if (!pr)
    return (
      <Button variant="ghost" size="sm" onClick={() => update()}>
        Simulate follow-up
      </Button>
    );
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="sm" variant="ghost">
          <FlaskConical />
          Simulate update
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => update("comment")}>New comment</DropdownMenuItem>
        {pr.ci !== "Failed" && (
          <DropdownMenuItem onSelect={() => update("failed")}>CI failed</DropdownMenuItem>
        )}
        {pr.ci !== "Passed" && (
          <DropdownMenuItem onSelect={() => update("passed")}>CI passed</DropdownMenuItem>
        )}
        <DropdownMenuItem onSelect={() => update("review")}>Review arrived</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
