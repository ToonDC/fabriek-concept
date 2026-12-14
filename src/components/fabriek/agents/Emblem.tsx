import {
  BookOpenCheck,
  Boxes,
  Braces,
  FlaskConical,
  GitMerge,
  Monitor,
  PenLine,
  ScanEye,
  ShieldCheck,
  TestTube2,
} from "lucide-react";
import { cn } from "@/lib/utils";

const icons: Record<string, typeof Braces> = {
  forge: Braces,
  scribe: PenLine,
  tessel: FlaskConical,
  verity: BookOpenCheck,
  splice: GitMerge,
  sentinel: ShieldCheck,
  lens: ScanEye,
  pixel: Monitor,
  probe: TestTube2,
};
export function Emblem({ id, small }: { id: string; small?: boolean }) {
  const Icon = icons[id] ?? Boxes;
  return (
    <span
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-lg border border-current/10",
        small && "size-7 rounded-md",
        ["tessel", "probe", "pixel"].includes(id)
          ? "bg-info-soft text-info"
          : ["scribe", "lens"].includes(id)
            ? "bg-warning-soft text-warning"
            : "bg-accent text-primary",
      )}
    >
      <Icon className={small ? "size-3.5" : "size-[18px]"} />
    </span>
  );
}
