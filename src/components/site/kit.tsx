// Small shared building blocks: buttons, labels, status marks, the Proof Line and the page template.
import { CircleAlert, CircleCheck, CircleX } from "lucide-react";
import type { ReactNode } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { Status } from "@/lib/types";

type Variant = "primary" | "ink" | "line" | "quiet";
export function btn(variant: Variant = "primary", small = false) {
  return cn(
    "inline-flex cursor-pointer items-center justify-center gap-2 rounded-sm border text-left font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50",
    small ? "min-h-9 px-3 text-sm" : "min-h-11 px-4 text-base",
    variant === "primary" &&
      "border-primary bg-primary text-primary-foreground hover:border-foreground hover:bg-foreground",
    variant === "ink" &&
      "border-foreground bg-foreground text-background hover:border-primary hover:bg-primary",
    variant === "line" && "border-foreground bg-card text-foreground hover:bg-highlight",
    variant === "quiet" &&
      "border-transparent px-0 underline decoration-primary decoration-2 underline-offset-4 hover:text-primary",
  );
}
export const linkCls =
  "font-medium underline decoration-primary decoration-2 underline-offset-4 hover:text-primary";
export const fieldCls =
  "w-full rounded-sm border border-input bg-card px-3 py-2 text-base placeholder:text-muted-foreground";

export function StatusMark({ status, className }: { status: Status; className?: string }) {
  const Icon = status === "Covered" ? CircleCheck : status === "Partial" ? CircleAlert : CircleX;
  const color =
    status === "Covered" ? "text-covered" : status === "Partial" ? "text-partial" : "text-gap";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-sm font-medium whitespace-nowrap",
        color,
        className,
      )}
    >
      <Icon className="size-4 shrink-0" aria-hidden />
      {status}
    </span>
  );
}

const LINE_WORDS: Record<Status, string> = {
  Covered: "complete, proof accepted",
  Partial: "dashed, proof needs attention",
  Gap: "broken, proof missing",
};
/** The Proof Line: requirement, evidence, decision. Complete when Covered, dashed when Partial, broken when Gap. */
export function ProofLine({
  status,
  labels = false,
  className,
}: {
  status: Status;
  labels?: boolean;
  className?: string;
}) {
  const seg = "h-0 flex-1 border-t-[3px] border-coral";
  const dot = "size-3 shrink-0 rounded-full border-[3px]";
  return (
    <span
      role="img"
      aria-label={`Proof line: ${LINE_WORDS[status]}`}
      className={cn("block w-full min-w-24", className)}
    >
      <span key={status} className="proof-draw flex items-center">
        <span className={cn(dot, "border-foreground bg-foreground")} />
        {status === "Gap" ? (
          <>
            <span className={cn(seg, "max-w-[35%]")} />
            <CircleX className="mx-1 size-4 shrink-0 text-gap" aria-hidden />
            <span className="h-0 flex-1 border-t border-dashed border-input" />
            <span className={cn(dot, "border-input bg-background")} />
            <span className="h-0 flex-1 border-t border-dashed border-input" />
            <span className={cn(dot, "border-input bg-background")} />
          </>
        ) : (
          <>
            <span className={cn(seg, status === "Partial" && "border-dashed")} />
            <span
              className={cn(
                dot,
                "border-coral",
                status === "Covered" ? "bg-coral" : "bg-background",
              )}
            />
            <span className={cn(seg, status === "Partial" && "border-dashed")} />
            <span
              className={cn(
                dot,
                "border-foreground",
                status === "Covered" ? "bg-foreground" : "bg-background",
              )}
            />
          </>
        )}
      </span>
      {labels && (
        <span className="mt-1 flex justify-between text-sm text-muted-foreground" aria-hidden>
          <span>Requirement</span>
          <span>Evidence</span>
          <span>Decision</span>
        </span>
      )}
    </span>
  );
}

/** Labelled select built on the project's select component. */
export function Choose<T extends string>({
  label,
  value,
  onChange,
  options,
  hideLabel = false,
  className,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: readonly (T | { value: T; label: string })[];
  hideLabel?: boolean;
  className?: string;
}) {
  return (
    <label className={cn("block text-sm", className)}>
      <span className={hideLabel ? "sr-only" : "mb-1 block font-medium"}>{label}</span>
      <Select value={value} onValueChange={(v) => onChange(v as T)}>
        <SelectTrigger aria-label={label} className="h-9 border-input text-sm">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => {
            const v = typeof o === "string" ? o : o.value;
            return (
              <SelectItem key={v} value={v}>
                {typeof o === "string" ? o : o.label}
              </SelectItem>
            );
          })}
        </SelectContent>
      </Select>
    </label>
  );
}

/** The one shared page template. */
export function Page({
  label,
  title,
  lede,
  children,
  wide = false,
}: {
  label: string;
  title: string;
  lede?: ReactNode;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <main
      id="main"
      className={cn(
        "mx-auto w-full px-4 pt-8 pb-20 md:px-8 md:pt-12",
        wide ? "max-w-7xl" : "max-w-6xl",
      )}
    >
      <header className="max-w-3xl">
        <p className="label-serif">{label}</p>
        <h1 className="title mt-2">{title}</h1>
        {lede && <p className="mt-4 text-lg text-muted-foreground">{lede}</p>}
      </header>
      {children}
    </main>
  );
}
/** A major section: thick rule, italic label in the margin, content beside it. */
export function Block({
  label,
  title,
  children,
  id,
  stack = false,
}: {
  label: string;
  title?: string;
  children: ReactNode;
  id?: string;
  stack?: boolean;
}) {
  return (
    <section
      id={id}
      className={cn(
        "rule-thick mt-12 grid gap-4 pt-4 md:gap-8",
        !stack && "md:grid-cols-[200px_minmax(0,1fr)]",
      )}
    >
      <div>
        <p className="label-serif">{label}</p>
        {title && <h2 className="mt-1 text-xl">{title}</h2>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}
export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="border border-dashed border-input bg-card p-6">
      <p className="text-lg font-medium">{title}</p>
      {children && <div className="mt-2 text-muted-foreground">{children}</div>}
    </div>
  );
}
export function Id({ children }: { children: ReactNode }) {
  return <span className="id-mono">{children}</span>;
}
