import { ArrowLeft, ArrowRight } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { btn } from "./kit";

export interface Slide {
  label: string;
  title: string;
  body: ReactNode;
}
/** A slide deck with button and keyboard controls (arrow keys, Home, End). */
export function Deck({ name, slides }: { name: string; slides: Slide[] }) {
  const [i, setI] = useState(0);
  const go = (n: number) => setI(Math.max(0, Math.min(slides.length - 1, n)));
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement | null)?.closest("input,textarea,select,[contenteditable]"))
        return;
      if (e.key === "ArrowRight" || e.key === "PageDown")
        setI((n) => Math.min(slides.length - 1, n + 1));
      if (e.key === "ArrowLeft" || e.key === "PageUp") setI((n) => Math.max(0, n - 1));
      if (e.key === "Home") setI(0);
      if (e.key === "End") setI(slides.length - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [slides.length]);
  const s = slides[i];
  if (!s) return null;
  return (
    <main id="main" className="mx-auto max-w-6xl px-4 pt-8 pb-20 md:px-8">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="label-serif">{name}</p>
        <p className="text-sm text-muted-foreground">Use the arrow keys or the buttons.</p>
      </div>
      <section
        aria-roledescription="slide"
        aria-label={`Slide ${i + 1} of ${slides.length}: ${s.label}`}
        aria-live="polite"
        className="mt-3 flex min-h-[460px] flex-col border-4 border-foreground bg-card p-6 md:min-h-[520px] md:p-12"
      >
        <p className="flex items-baseline justify-between gap-4">
          <span className="label-serif">{s.label}</span>
          <span className="id-mono">
            {String(i + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}
          </span>
        </p>
        <h1 className="display mt-4 max-w-4xl">{s.title}</h1>
        <div className="mt-6 max-w-3xl text-lg md:text-xl">{s.body}</div>
      </section>
      <div className="mt-4 flex items-center justify-between gap-3">
        <button type="button" className={btn("line")} onClick={() => go(i - 1)} disabled={i === 0}>
          <ArrowLeft className="size-4" aria-hidden />
          Previous
        </button>
        <ol className="hidden flex-wrap justify-center gap-x-4 sm:flex">
          {slides.map((x, n) => (
            <li key={x.label}>
              <button
                type="button"
                onClick={() => go(n)}
                aria-current={n === i ? "true" : undefined}
                className={cn(
                  "cursor-pointer py-1 text-sm",
                  n === i
                    ? "font-medium underline decoration-coral decoration-[3px] underline-offset-4"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {x.label}
              </button>
            </li>
          ))}
        </ol>
        <button
          type="button"
          className={btn("primary")}
          onClick={() => go(i + 1)}
          disabled={i === slides.length - 1}
        >
          Next
          <ArrowRight className="size-4" aria-hidden />
        </button>
      </div>
    </main>
  );
}
export function Points({ items }: { items: ReactNode[] }) {
  return (
    <ul className="grid gap-3">
      {items.map((x, i) => (
        <li key={i} className="grid grid-cols-[28px_minmax(0,1fr)] border-t border-border pt-3">
          <span className="id-mono pt-1">{i + 1}</span>
          <span>{x}</span>
        </li>
      ))}
    </ul>
  );
}
