import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { InputGroupButton } from "@/components/ui/input-group";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { modelGroups, type ChatOptions } from "@/lib/fabriek/chat-models";

export function ModelSelector({
  value,
  onChange,
}: {
  value: ChatOptions;
  onChange: (options: ChatOptions) => void;
}) {
  return (
    <div className="flex min-w-0 items-center gap-0.5">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <InputGroupButton
            size="sm"
            className="min-w-0 px-1.5 text-xs text-foreground"
            aria-label={"Model · " + value.model}
          >
            <span className="truncate">{value.model}</span>
            <ChevronDown className="size-3" />
          </InputGroupButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="start" collisionPadding={10} className="w-52">
          <DropdownMenuRadioGroup
            value={value.model}
            onValueChange={(model) => onChange({ ...value, model })}
          >
            {modelGroups.map(({ name, models }) => (
              <DropdownMenuGroup key={name}>
                <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">
                  {name}
                </DropdownMenuLabel>
                {models.map((m) => (
                  <DropdownMenuRadioItem
                    className="cursor-pointer max-[900px]:min-h-11"
                    key={m}
                    value={m}
                  >
                    {m}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuGroup>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <InputGroupButton
            size="sm"
            className="shrink-0 px-1.5 text-xs"
            aria-label={"Effort · " + value.effort}
          >
            <SlidersHorizontal className="size-3.5 max-[360px]:hidden" />
            {value.effort}
            <ChevronDown className="size-3" />
          </InputGroupButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="center" collisionPadding={10} className="w-44">
          <DropdownMenuLabel className="text-xs text-muted-foreground">
            Reasoning effort
          </DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={value.effort}
            onValueChange={(effort) => onChange({ ...value, effort })}
          >
            {["Low", "Medium", "High"].map((e) => (
              <DropdownMenuRadioItem
                className="cursor-pointer max-[900px]:min-h-11"
                value={e}
                key={e}
              >
                {e}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
