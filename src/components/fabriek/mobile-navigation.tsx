import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useRouter, useRouterState } from "@tanstack/react-router";
import { useFabriek } from "@/lib/fabriek/store";
import { useIsMobile } from "@/hooks/use-mobile";

export function parentRoute(href: string) {
  const [path, query] = href.split("?");
  if (query && (path === "/agents" || path === "/settings")) return path;
  return "/";
}

type Visit = { href: string; attention?: boolean; restore?: (() => void) | undefined };
const Navigation = createContext<{
  back: () => void;
  attention: boolean;
  setAttention: (open: boolean) => void;
  activePR?: string | undefined;
  setActivePR?: (id: string | undefined) => void;
  href: string;
  memory?: Map<string, unknown>;
  leavePanel: (restore: () => void) => void;
}>({ attention: false, setAttention: () => {}, back: () => {}, href: "", leavePanel: () => {} });
export const useMobileNavigation = () => useContext(Navigation);

// A session belongs to this provider, never to another tab or SSR request.
export function useScreenState<T>(key: string | null, initial: T) {
  const { memory } = useMobileNavigation();
  const [value, setValue] = useState<T>(() =>
    key !== null && memory?.has(key) ? (memory.get(key) as T) : initial,
  );
  useLayoutEffect(() => {
    if (key !== null) memory?.set(key, value);
  }, [memory, key, value]);
  return [value, setValue] as const;
}

export function useProjectScope(key: string | null, initial = "all") {
  const { projects } = useFabriek();
  const [stored, setScope] = useScreenState(key, initial);
  const scope = projects.some((p) => p.id === stored) ? stored : "all";
  useLayoutEffect(() => {
    if (scope !== stored) setScope(scope);
  }, [scope, stored, setScope]);
  return [scope, setScope] as const;
}

export function MobileNavigation({ children }: { children: ReactNode }) {
  const mobile = useIsMobile();
  const router = useRouter();
  const href = useRouterState({ select: (s) => s.location.href });
  const [memory] = useState(() => new Map<string, unknown>());
  const [attention, setAttention] = useState(false);
  const [activePR, setActivePR] = useState<string>();
  const visits = useRef<Visit[]>([]);
  const returning = useRef<Visit | null>(null);
  const restore = useRef<Visit["restore"]>(undefined);
  useLayoutEffect(
    () =>
      router.subscribe("onBeforeNavigate", ({ fromLocation: from, toLocation: to }) => {
        if (!from || !mobile) return;
        memory.set("scroll:" + from.href, window.scrollY);
        setAttention(false);
        if (returning.current) return;
        if (to.pathname === "/" || to.pathname === "/projects") visits.current = [];
        else if (
          from.pathname !== to.pathname ||
          parentRoute(to.href) === from.href ||
          restore.current
        ) {
          visits.current.push({
            href: from.href,
            attention: attention && !!restore.current,
            restore: restore.current,
          });
        }
        restore.current = undefined;
      }),
    [router, mobile, memory, attention],
  );
  useLayoutEffect(() => {
    const target = returning.current;
    returning.current = null;
    if (!mobile) return;
    if (target?.attention) setAttention(true);
    const id = requestAnimationFrame(() => {
      const saved = memory.get("scroll:" + href);
      if (typeof saved === "number") window.scrollTo(0, saved);
      target?.restore?.();
    });
    return () => cancelAnimationFrame(id);
  }, [href, memory, mobile]);
  function back() {
    const target = visits.current.pop() ?? { href: parentRoute(href) };
    if (target.href === href) {
      target.restore?.();
      return;
    }
    returning.current = target;
    void router.navigate({ href: target.href, replace: true });
  }
  return (
    <Navigation.Provider
      value={{
        back,
        attention,
        setAttention,
        activePR,
        setActivePR,
        href,
        memory,
        leavePanel: (fn) => {
          if (mobile) restore.current = fn;
        },
      }}
    >
      {children}
    </Navigation.Provider>
  );
}

export function ProjectSelect({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const { projects } = useFabriek();
  return (
    <select
      className="mobile-select"
      aria-label="Project filter"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="all">All projects</option>
      {projects.map((p) => (
        <option key={p.id} value={p.id}>
          {p.name}
        </option>
      ))}
    </select>
  );
}
