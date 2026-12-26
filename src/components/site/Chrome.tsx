import { Link, useRouter, type ErrorComponentProps, type LinkProps } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { setRole } from "@/lib/actions";
import { hardReset, storageWorks, useDemo, useHydrated } from "@/lib/store";
import type { Role } from "@/lib/types";
import { cn } from "@/lib/utils";
import { btn, linkCls } from "./kit";

type To = NonNullable<LinkProps["to"]>;
const NAV: { to: To; label: string }[] = [
  { to: "/tour", label: "Tour" },
  { to: "/app", label: "Workspace" },
  { to: "/docs", label: "How it works" },
  { to: "/features", label: "Features" },
];

export function Wordmark() {
  return (
    <Link
      to="/"
      className="flex items-center gap-2 text-xl font-extrabold tracking-tight"
      aria-label="BidReady home"
    >
      <span className="flex w-9 items-center" aria-hidden>
        <span className="size-2.5 rounded-full bg-foreground" />
        <span className="h-0 flex-1 border-t-[3px] border-coral" />
        <span className="size-2.5 rounded-full bg-coral" />
      </span>
      BidReady
    </Link>
  );
}

export function RoleSwitch({ className }: { className?: string }) {
  const { state, apply } = useDemo();
  return (
    <div
      role="group"
      aria-label="Demo role"
      className={cn("flex items-center gap-2 text-sm", className)}
    >
      <span className="text-muted-foreground">Role</span>
      <div className="flex border border-foreground">
        {(["Writer", "Admin"] as Role[]).map((r) => (
          <button
            key={r}
            type="button"
            aria-pressed={state.role === r}
            onClick={() => apply((s) => setRole(s, r))}
            className={cn(
              "min-h-9 cursor-pointer px-3 font-medium",
              state.role === r ? "bg-foreground text-background" : "bg-card hover:bg-highlight",
            )}
          >
            {r}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Header() {
  const [open, setOpen] = useState(false);
  const hydrated = useHydrated();
  const router = useRouter();
  useEffect(() => router.subscribe("onResolved", () => setOpen(false)), [router]);
  const links = NAV.map((n) => (
    <Link
      key={n.label}
      to={n.to}
      className="py-2 font-medium hover:text-primary"
      activeProps={{ className: "underline decoration-coral decoration-[3px] underline-offset-8" }}
    >
      {n.label}
    </Link>
  ));
  return (
    <header className="border-b-4 border-foreground bg-background" data-ready={hydrated}>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-card focus:p-2"
      >
        Skip to content
      </a>
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 md:px-8">
        <Wordmark />
        <nav aria-label="Main" className="hidden items-center gap-6 md:flex">
          {links}
          <RoleSwitch />
        </nav>
        <button
          type="button"
          className={cn(btn("line", true), "md:hidden")}
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen(!open)}
        >
          {open ? <X className="size-4" aria-hidden /> : <Menu className="size-4" aria-hidden />}
          Menu
        </button>
      </div>
      {open && (
        <nav
          id="mobile-menu"
          aria-label="Main"
          className="flex flex-col gap-1 border-t border-border px-4 py-3 md:hidden"
        >
          {links}
          <RoleSwitch className="mt-2" />
        </nav>
      )}
      {hydrated && !storageWorks() && (
        <p
          role="status"
          className="border-t border-foreground bg-highlight px-4 py-2 text-sm md:px-8"
        >
          Storage is blocked in this browser. Your changes are kept in memory and are lost when you
          refresh.
        </p>
      )}
    </header>
  );
}

const FOOT: { title: string; links: { to: To; label: string }[] }[] = [
  {
    title: "Product",
    links: [
      { to: "/tour", label: "60-second tour" },
      { to: "/app", label: "Workspace" },
      { to: "/app/new", label: "New bid" },
      { to: "/app/pipeline", label: "Pipeline" },
      { to: "/app/evidence", label: "Evidence library" },
    ],
  },
  {
    title: "Understand",
    links: [
      { to: "/docs", label: "How it works" },
      { to: "/features", label: "Features you can test" },
      { to: "/architecture", label: "Architecture" },
      { to: "/presentation", label: "Presentation" },
      { to: "/pitchdeck", label: "Pitch deck" },
      { to: "/prompt", label: "Build prompt" },
    ],
  },
  {
    title: "Trust",
    links: [
      { to: "/security", label: "Security and Attack the AI" },
      { to: "/audit", label: "Audit log" },
      { to: "/data", label: "Data" },
      { to: "/admin", label: "Admin" },
    ],
  },
  {
    title: "Demo access",
    links: [
      { to: "/login", label: "Log in for demo" },
      { to: "/demo-user", label: "Open as demo Writer" },
      { to: "/demo-admin", label: "Open as demo Admin" },
      { to: "/logout", label: "Log out" },
    ],
  },
];
export function Footer() {
  return (
    <footer className="border-t-4 border-foreground bg-card">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 md:px-8 lg:grid-cols-[1.4fr_repeat(4,1fr)]">
        <div>
          <Wordmark />
          <p className="label-serif mt-3">Win the bid you can prove.</p>
          <p className="mt-4 text-sm text-muted-foreground">
            Synthetic demo data. Meghna Digital Ltd, its staff and every buyer are fictional. Demo
            roles are a simulation, not real authentication.
          </p>
        </div>
        {FOOT.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <p className="label-serif">{col.title}</p>
            <ul className="mt-2 space-y-1">
              {col.links.map((l) => (
                <li key={l.label}>
                  <Link
                    to={l.to}
                    className="inline-block py-1 text-sm hover:text-primary hover:underline"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
    </footer>
  );
}

/** Error boundary shown for any route. Never a blank screen. */
export function RouteError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  useEffect(() => console.error(error), [error]);
  return (
    <main id="main" className="mx-auto max-w-2xl px-4 py-16 md:px-8" role="alert">
      <p className="label-serif">Something broke</p>
      <h1 className="title mt-2">This page did not load.</h1>
      <p className="mt-4 text-lg text-muted-foreground">
        Try again first. If it still fails, reset the demo data: that restores the original sample
        bids and clears your changes in this browser.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <button
          type="button"
          className={btn("primary")}
          onClick={() => {
            void router.invalidate();
            reset();
          }}
        >
          Try again
        </button>
        <button
          type="button"
          className={btn("line")}
          onClick={() => {
            hardReset();
            void router.invalidate();
            reset();
          }}
        >
          Reset demo data
        </button>
        <a href="/" className={btn("quiet")}>
          Go to the home page
        </a>
      </div>
    </main>
  );
}

export function NotFound() {
  return (
    <main id="main" className="mx-auto max-w-3xl px-4 py-16 md:px-8">
      <p className="label-serif">Error 404</p>
      <h1 className="display mt-2">No proof this page exists.</h1>
      <p className="mt-4 text-lg text-muted-foreground">
        The address may be mistyped, or the bid may have been removed by a data reset. These pages
        do exist:
      </p>
      <ul className="mt-6 grid gap-2 sm:grid-cols-2">
        <li>
          <Link to="/tour" className={linkCls}>
            Start the 60-second tour
          </Link>
        </li>
        <li>
          <Link to="/app" className={linkCls}>
            Open the workspace
          </Link>
        </li>
        <li>
          <Link to="/features" className={linkCls}>
            Features you can test
          </Link>
        </li>
        <li>
          <Link to="/docs" className={linkCls}>
            How BidReady works
          </Link>
        </li>
        <li>
          <Link to="/" className={linkCls}>
            Home page
          </Link>
        </li>
        <li>
          <Link to="/data" className={linkCls}>
            Reset demo data
          </Link>
        </li>
      </ul>
    </main>
  );
}
