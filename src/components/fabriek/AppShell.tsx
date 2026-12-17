import { MobileShell } from "./MobileShell";
import { useIsMobile } from "@/hooks/use-mobile";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Activity,
  Bot,
  ChevronsLeft,
  ChevronsRight,
  ClipboardCheck,
  FlaskConical,
  FolderGit2,
  FileText,
  ListChecks,
  Menu,
  MessageSquare,
  Monitor,
  Moon,
  Search,
  Settings,
  SquareCode,
  Sun,
  WifiOff,
  Wifi,
  Loader2,
  Hourglass,
  X,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useFabriek, type SimState, type ThemePref } from "@/lib/fabriek/store";
import { AttentionRail } from "./AttentionRail";
import { FloatingFactoryChat } from "./FactoryChat";
import { Wordmark } from "./Brand";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export const nav = [
  { to: "/", label: "Projects", icon: FolderGit2 },
  { to: "/chat", label: "Chat", icon: MessageSquare },
  { to: "/jobs", label: "Jobs", icon: ListChecks },
  { to: "/agents", label: "Agents", icon: Bot },
  { to: "/planning", label: "Planning review", icon: FileText },
  { to: "/reviews", label: "Reviews & approvals", icon: ClipboardCheck },
  { to: "/ide", label: "Review IDE", icon: SquareCode },
  { to: "/activity", label: "Activity", icon: Activity },
  { to: "/settings", label: "Settings", icon: Settings },
] as const;

function NavList({ collapsed, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { jobs } = useFabriek();
  const pending = jobs.filter(
    (j) => j.attention?.kind === "decision" || j.attention?.kind === "renewal",
  ).length;

  return (
    <nav className="flex flex-col gap-0.5" aria-label="Main">
      {nav.map((item) => {
        const active =
          item.to === "/" ? path === "/" || path.startsWith("/projects") : path.startsWith(item.to);
        const link = (
          <Link
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={cn(
              "group relative flex h-9 items-center gap-3 rounded-md px-2.5 text-sm transition-colors",
              "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
              active && "bg-sidebar-accent font-medium text-sidebar-accent-foreground",
              collapsed && "justify-center px-0",
            )}
            aria-current={active ? "page" : undefined}
          >
            {active && (
              <span
                className="absolute left-0 top-1.5 h-6 w-[3px] rounded-r bg-sidebar-primary"
                aria-hidden="true"
              />
            )}
            <item.icon className="size-[18px] shrink-0" aria-hidden="true" />
            {!collapsed && <span className="truncate">{item.label}</span>}
            {!collapsed && item.to === "/reviews" && pending > 0 && (
              <span className="ml-auto rounded-full bg-sidebar-primary px-1.5 font-mono text-[11px] font-semibold text-sidebar-primary-foreground">
                {pending}
              </span>
            )}
          </Link>
        );
        if (!collapsed) return link;
        return (
          <Tooltip key={item.to}>
            <TooltipTrigger asChild>{link}</TooltipTrigger>
            <TooltipContent side="right">{item.label}</TooltipContent>
          </Tooltip>
        );
      })}
    </nav>
  );
}

function SidebarFooter({ collapsed }: { collapsed?: boolean }) {
  const { projects } = useFabriek();
  if (collapsed) return null;
  return (
    <div className="rounded-md border border-sidebar-border p-3 font-mono text-[11px] leading-relaxed text-sidebar-foreground/60">
      <div className="text-sidebar-foreground/90">fabriekd · localhost:7420</div>
      <div>{projects.length} projects · 10 agents observed</div>
    </div>
  );
}

const themeOptions: { value: ThemePref; label: string; icon: typeof Sun }[] = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

export function ThemeSelector({ className }: { className?: string }) {
  const { theme, setTheme } = useFabriek();
  return (
    <div
      role="radiogroup"
      aria-label="Theme"
      className={cn("flex h-9 items-center rounded-md border bg-surface-sunken p-0.5", className)}
    >
      {themeOptions.map((o) => (
        <Tooltip key={o.value}>
          <TooltipTrigger asChild>
            <button
              role="radio"
              aria-checked={theme === o.value}
              aria-label={o.label}
              onClick={() => setTheme(o.value)}
              className={cn(
                "grid h-7 w-8 place-items-center rounded text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                theme === o.value && "bg-card text-foreground shadow-sm",
              )}
            >
              <o.icon className="size-4" aria-hidden="true" />
            </button>
          </TooltipTrigger>
          <TooltipContent>{o.label} theme</TooltipContent>
        </Tooltip>
      ))}
    </div>
  );
}

const connection: Record<
  SimState,
  { label: string; detail: string; icon: typeof Wifi; cls: string; dot: string }
> = {
  live: {
    label: "Connected",
    detail: "fabriekd on localhost:7420 · updated just now",
    icon: Wifi,
    cls: "text-success",
    dot: "bg-success",
  },
  loading: {
    label: "Connecting",
    detail: "Reaching the local Fabriek service…",
    icon: Loader2,
    cls: "text-muted-foreground",
    dot: "bg-muted-foreground",
  },
  empty: {
    label: "Connected",
    detail: "Connected · no work in the factory",
    icon: Wifi,
    cls: "text-success",
    dot: "bg-success",
  },
  disconnected: {
    label: "Disconnected",
    detail: "Can't reach localhost:7420 · showing snapshot from 10:52",
    icon: WifiOff,
    cls: "text-danger",
    dot: "bg-danger",
  },
  stale: {
    label: "Data 14 min old",
    detail: "Service responding slowly · last full update 10:49",
    icon: Hourglass,
    cls: "text-warning",
    dot: "bg-warning",
  },
};

export function ConnectionStatus() {
  const { sim } = useFabriek();
  const c = connection[sim];
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          tabIndex={0}
          className="hidden h-9 items-center gap-2 rounded-md border bg-card px-2.5 text-xs font-medium md:inline-flex"
        >
          <span className={cn("size-2 rounded-full", c.dot)} aria-hidden="true" />
          <c.icon
            className={cn("size-3.5", c.cls, sim === "loading" && "motion-safe:animate-spin")}
            aria-hidden="true"
          />
          <span className="text-foreground">{c.label}</span>
        </span>
      </TooltipTrigger>
      <TooltipContent>{c.detail}</TooltipContent>
    </Tooltip>
  );
}

export const simOptions: { value: SimState; label: string }[] = [
  { value: "live", label: "Live (normal)" },
  { value: "loading", label: "Loading" },
  { value: "empty", label: "Empty factory" },
  { value: "disconnected", label: "Disconnected" },
  { value: "stale", label: "Stale data" },
];

function SimPicker() {
  const { sim, setSim } = useFabriek();
  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <button
              aria-label="Preview a state"
              className={cn(
                "grid size-9 place-items-center rounded-md border bg-card text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                sim !== "live" && "border-warning/50 bg-warning-soft text-warning",
              )}
            >
              <FlaskConical className="size-4" aria-hidden="true" />
            </button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent>Preview loading, empty, disconnected and stale states</TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="text-xs text-muted-foreground">
          Preview state (prototype)
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup value={sim} onValueChange={(v) => setSim(v as SimState)}>
          {simOptions.map((o) => (
            <DropdownMenuRadioItem key={o.value} value={o.value}>
              {o.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function TopBar({ onMenu }: { onMenu: () => void }) {
  const store = useFabriek();
  const { project, setProject, projects } = store;
  const navigate = useNavigate();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const ide = path === "/ide";
  const agents = path === "/agents";
  const search = agents ? store.agentSearch : ide ? store.ideSearch : store.search;
  const setSearch = agents ? store.setAgentSearch : ide ? store.setIdeSearch : store.setSearch;
  return (
    <header className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/75">
      <div className="flex h-14 items-center gap-2 px-3 sm:px-5">
        <button
          onClick={onMenu}
          aria-label="Open navigation"
          className="grid size-9 place-items-center rounded-md border bg-card lg:hidden"
        >
          <Menu className="size-4" aria-hidden="true" />
        </button>
        <Select
          value={project}
          onValueChange={(value) => {
            setProject(value);
            if (path.startsWith("/projects/")) {
              if (value === "all") navigate({ to: "/" });
              else
                navigate({ to: "/projects/$projectId", params: { projectId: value }, search: {} });
            }
          }}
        >
          <SelectTrigger className="h-9 w-[150px] bg-card sm:w-[180px]" aria-label="Project filter">
            <FolderGit2 className="size-4 text-muted-foreground" aria-hidden="true" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All projects</SelectItem>
            {projects.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="relative min-w-0 flex-1 sm:max-w-sm">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              agents
                ? "Search runs and definitions…"
                : ide
                  ? "Search PRs, projects, branches…"
                  : "Search jobs, IDs, agents…"
            }
            aria-label={
              agents ? "Search runs and definitions" : ide ? "Search pull requests" : "Search jobs"
            }
            className="h-9 bg-card pl-8 pr-8"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
        <div className="ml-auto flex items-center gap-2">
          <ConnectionStatus />
          <SimPicker />
          <ThemeSelector className="hidden sm:flex" />
        </div>
      </div>
    </header>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const mobile = useIsMobile();
  const focused = useRouterState({
    select: (s) => ["/chat", "/planning", "/ide", "/agents"].includes(s.location.pathname),
  });
  const [collapsed, setCollapsed] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen">
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-sidebar-border bg-sidebar transition-[width] duration-200 lg:flex",
          collapsed ? "w-16" : "w-60",
        )}
      >
        <div
          className={cn(
            "flex h-14 items-center border-b border-sidebar-border",
            collapsed ? "justify-center" : "px-4",
          )}
        >
          <Link to="/" aria-label="Fabriek overview">
            <Wordmark collapsed={collapsed} />
          </Link>
        </div>
        <div className={cn("flex-1 overflow-y-auto py-4", collapsed ? "px-2" : "px-3")}>
          <NavList collapsed={collapsed} />
        </div>
        <div className={cn("space-y-2 pb-3", collapsed ? "px-2" : "px-3")}>
          <SidebarFooter collapsed={collapsed} />
          <button
            onClick={() => setCollapsed((c) => !c)}
            className={cn(
              "flex h-9 w-full items-center gap-2 rounded-md px-2.5 text-xs text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
              collapsed && "justify-center px-0",
            )}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <ChevronsRight className="size-4" /> : <ChevronsLeft className="size-4" />}
            {!collapsed && "Collapse"}
          </button>
        </div>
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-72 border-sidebar-border bg-sidebar p-0">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <div className="flex h-14 items-center border-b border-sidebar-border px-4">
            <Wordmark />
          </div>
          <div className="space-y-4 p-3">
            <NavList onNavigate={() => setMobileOpen(false)} />
            <SidebarFooter />
          </div>
        </SheetContent>
      </Sheet>

      <div className={cn("transition-[padding] duration-200", collapsed ? "lg:pl-16" : "lg:pl-60")}>
        {mobile ? <MobileShell items={nav} /> : <TopBar onMenu={() => setMobileOpen(true)} />}
        <main
          className={cn(
            "mx-auto grid w-full max-w-[1800px] gap-5 px-3 py-4 sm:px-4",
            !focused && "min-[900px]:grid-cols-[minmax(0,1fr)_280px]",
          )}
        >
          <div className="min-w-0">{children}</div>
          {!focused && !mobile && <AttentionRail />}
        </main>
        {!mobile && <FloatingFactoryChat />}
      </div>
    </div>
  );
}
