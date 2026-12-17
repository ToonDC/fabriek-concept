import { MobileAttention } from "./MobileAttention";
import { Link, useRouterState } from "@tanstack/react-router";
import { ArrowLeft, ChevronRight, Ellipsis } from "lucide-react";
import { useEffect, useState } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { MascotMark } from "./Brand";
import { useMobileNavigation } from "./mobile-navigation";
import type { nav } from "./AppShell";

export function MobileShell({ items }: { items: typeof nav }) {
  const tabs = [items[0], items[2], items[5], items[1]];

  const others = items.filter((item) => !tabs.some((t) => t.to === item.to));
  const { back } = useMobileNavigation();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [menu, setMenu] = useState(false);
  const root = path === "/" || path === "/projects";
  const active = root || path.startsWith("/projects/") ? "/" : path;
  const title = path.startsWith("/projects/")
    ? "Factory floor"
    : items.find((n) => n.to === active)?.label;
  useEffect(() => {
    const v = window.visualViewport;
    if (!v) return;
    const update = () => {
      const style = document.documentElement.style;
      if (v.height < window.innerHeight - 110) style.setProperty("--keyboard-open", "1");
      else if (style.getPropertyValue("--keyboard-open")) {
        style.removeProperty("--keyboard-open");
        document.querySelector<HTMLTextAreaElement>(".chat-page textarea:focus")?.blur();
      }
      style.setProperty("--view-height", v.height + "px");
      style.setProperty("--view-top", v.offsetTop + "px");
    };
    update();
    v.addEventListener("resize", update);
    v.addEventListener("scroll", update);
    return () => {
      v.removeEventListener("resize", update);
      v.removeEventListener("scroll", update);
    };
  }, []);
  return (
    <>
      <header className="mobile-head">
        {root ? (
          <MascotMark />
        ) : (
          <button aria-label="Back" onClick={back} className="touch-icon">
            <ArrowLeft size={21} />
          </button>
        )}
        <span className="font-display font-bold text-lg leading-tight">{title}</span>
        <MobileAttention />
      </header>
      <nav className="mobile-tabs" aria-label="Main">
        {tabs.map(({ label, to, icon: Icon }) => (
          <Link key={to} to={to} search={{}} aria-current={active === to ? "page" : undefined}>
            <Icon />
            {to === "/reviews" ? "Reviews" : label}
          </Link>
        ))}
        <button
          aria-current={others.some((n) => n.to === active) ? "page" : undefined}
          onClick={() => setMenu(true)}
        >
          <Ellipsis />
          More
        </button>
      </nav>
      <Sheet open={menu} onOpenChange={setMenu}>
        <SheetContent className="p-0">
          <SheetHeader>
            <SheetTitle>More</SheetTitle>
          </SheetHeader>
          <div className="mobile-list m-4">
            {others.map(({ label, to, icon: Icon }) => (
              <Link
                key={to}
                className="flex items-center p-4 gap-3 text-sm font-medium"
                to={to}
                search={{}}
                onClick={() => setMenu(false)}
              >
                <Icon className="text-primary" size={20} />
                {label}
                <ChevronRight size={17} className="ml-auto text-muted-foreground" />
              </Link>
            ))}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
