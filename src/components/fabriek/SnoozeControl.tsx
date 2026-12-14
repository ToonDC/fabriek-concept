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
}: {
  id: string;
  title: string;
  compact?: boolean;
}) {
  const { snooze, isSnoozed, wake } = useFabriek();
  if (isSnoozed(id))
    return (
      <Button size="sm" variant="outline" onClick={() => wake(id)}>
        Bring back now
      </Button>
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
        {(
          [
            ["hour", "For one hour"],
            ["tomorrow", "Until tomorrow at 9 AM"],
            ["change", "Until status changes"],
          ] as const
        ).map(([mode, label]) => (
          <DropdownMenuItem
            key={mode}
            onSelect={() => {
              snooze(id, mode);
              toast("Snoozed", {
                description: label,
                action: { label: "Undo", onClick: () => wake(id) },
              });
            }}
          >
            {label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function SampleUpdate({ id }: { id: string }) {
  const { prs, simulateUpdate } = useFabriek();
  const pr = prs.find((p) => p.id === id);
  function update(event?: PRUpdate) {
    simulateUpdate(id, event);
    toast("Sample update received");
  }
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
