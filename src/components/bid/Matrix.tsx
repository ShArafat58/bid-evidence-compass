import { CircleAlert, FlaskConical, Plus, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { btn, Empty, Id, Choose, ProofLine, StatusMark } from "@/components/site/kit";
import { linkEvidence, setOwner, unlinkEvidence } from "@/lib/actions";
import {
  expiryLabel,
  readiness,
  recommend,
  suggestEvidence,
  todayOf,
  topActions,
  viewBid,
  type ReqView,
  type Scored,
} from "@/lib/rules";
import { useDemo } from "@/lib/store";
import type { Status } from "@/lib/types";
import { cn } from "@/lib/utils";
import { EvidenceForm } from "./EvidenceForm";

const STATUSES: Status[] = ["Covered", "Partial", "Gap"];
const COLS =
  "md:grid md:grid-cols-[minmax(0,2.2fr)_minmax(88px,0.9fr)_minmax(0,2.1fr)_92px_156px] md:gap-4";

export function ScoreFigure({ score, label = "Readiness" }: { score: number; label?: string }) {
  return (
    <div>
      <p className="label-serif">{label}</p>
      <p
        className="display text-coral"
        aria-live="polite"
        aria-label={`${label} ${score} out of 100`}
      >
        <span className="text-foreground">{score}</span>
        <span className="text-xl font-medium tracking-normal text-muted-foreground"> / 100</span>
      </p>
    </div>
  );
}
function Arithmetic({ items }: { items: Scored[] }) {
  const r = readiness(items);
  const n = (l: string, s: Status) => items.filter((i) => i.level === l && i.status === s).length;
  return (
    <div className="text-sm">
      <p className="text-muted-foreground">
        Mandatory counts 3, optional counts 1. Covered is 1, Partial is 0.5, Gap is 0.
      </p>
      <p className="id-mono mt-2 break-words">
        Mandatory: {n("Mandatory", "Covered")}×3 + {n("Mandatory", "Partial")}×1.5 +{" "}
        {n("Mandatory", "Gap")}×0
        <br />
        Optional: {n("Optional", "Covered")}×1 + {n("Optional", "Partial")}×0.5 +{" "}
        {n("Optional", "Gap")}×0
        <br />
        100 × {r.sum} ÷ {r.total} = {r.total ? ((100 * r.sum) / r.total).toFixed(1) : "0"} →{" "}
        {r.score}
      </p>
    </div>
  );
}
function Verdict({ items }: { items: Scored[] }) {
  const rec = recommend(items);
  return (
    <div>
      <p className="text-sm text-muted-foreground">Rule recommendation</p>
      <p className="text-xl font-extrabold">{rec.choice}</p>
      <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm">
        {rec.reasons.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
    </div>
  );
}

function Row({ r, onAdd, readOnly }: { r: ReqView; onAdd: () => void; readOnly: boolean }) {
  const { state, apply } = useDemo();
  const today = todayOf(state);
  const sug = r.status === "Covered" ? null : suggestEvidence(r, state.evidence, state.links);
  const cell = "text-sm text-muted-foreground md:hidden";
  return (
    <li className={cn("border-t border-border py-4", COLS)} data-testid={`row-${r.id}`}>
      <div className="min-w-0">
        <p className="text-sm">
          <Id>{r.id}</Id> <span className="font-medium">{r.level}</span>{" "}
          <span className="text-muted-foreground">· {r.category}</span>
        </p>
        <p className="mt-1">{r.text}</p>
      </div>
      <div className="mt-3 md:mt-2">
        <ProofLine status={r.status} />
      </div>
      <div className="mt-3 min-w-0 md:mt-0">
        <p className={cell}>Evidence</p>
        {r.evidence.length === 0 && <p className="text-sm text-gap">No accepted evidence</p>}
        <ul className="space-y-1">
          {r.evidence.map((e) => (
            <li key={e.link.id} className="flex items-start justify-between gap-2 text-sm">
              <span className="min-w-0">
                <Id>{e.item.id}</Id> {e.item.title}
                <span
                  className={cn(
                    "block",
                    e.state === "Valid" ? "text-muted-foreground" : "font-medium text-partial",
                  )}
                >
                  {e.state !== "Valid" && (
                    <CircleAlert className="mr-1 inline size-4 align-text-bottom" aria-hidden />
                  )}
                  {e.state === "Needs review" ? "Needs review" : expiryLabel(e.item, today)}
                </span>
              </span>
              {!readOnly && (
                <button
                  type="button"
                  className="shrink-0 cursor-pointer p-1 hover:text-primary"
                  aria-label={`Remove ${e.item.id} from ${r.id}`}
                  onClick={() => apply((s) => unlinkEvidence(s, e.link.id))}
                >
                  <X className="size-4" aria-hidden />
                </button>
              )}
            </li>
          ))}
        </ul>
        {sug && !readOnly && (
          <div className="mt-2 border border-dashed border-input bg-card p-2 text-sm">
            <p>
              Suggested: <Id>{sug.evidence.id}</Id> {sug.evidence.title}, {sug.match}% match
            </p>
            <p className="text-muted-foreground">
              {sug.reason}. It counts only after you accept it.
            </p>
            <button
              type="button"
              className={cn(btn("line", true), "mt-2")}
              onClick={() =>
                apply((s) => linkEvidence(s, r.key, sug.evidence.id)) &&
                toast.success(`${sug.evidence.id} accepted for ${r.id}.`)
              }
            >
              Accept
            </button>
          </div>
        )}
        {!readOnly && (
          <button type="button" className={cn(btn("quiet", true), "mt-1")} onClick={onAdd}>
            <Plus className="size-4" aria-hidden />
            Add evidence<span className="sr-only"> for {r.id}</span>
          </button>
        )}
      </div>
      <div className="mt-3 md:mt-0">
        <p className={cell}>Status</p>
        <StatusMark status={r.status} />
      </div>
      <div className="mt-3 md:mt-0">
        <p className={cell}>Owner</p>
        <Choose
          label={`Owner of ${r.id}`}
          hideLabel
          value={r.ownerId}
          onChange={(v) => apply((s) => setOwner(s, r.key, v))}
          options={state.members.map((m) => ({ value: m.id, label: m.name }))}
        />
      </div>
    </li>
  );
}

function Simulator({ items, onClose }: { items: Scored[]; onClose: () => void }) {
  const [over, setOver] = useState<Record<string, Status>>({});
  const sim = items.map((i) => ({ ...i, status: over[i.id] ?? i.status }));
  const real = readiness(items).score;
  const next = topActions(sim, 1)[0];
  const changed = Object.keys(over).filter(
    (k) => over[k] !== items.find((i) => i.id === k)?.status,
  ).length;
  return (
    <section aria-label="What-if Simulator" className="border border-foreground bg-card p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-xl">What-if Simulator</h3>
          <p className="mt-1 inline-block bg-highlight px-2 text-sm font-medium">
            Simulation, not saved
          </p>
        </div>
        <button type="button" className={btn("line", true)} onClick={onClose}>
          Close simulator
        </button>
      </div>
      <div className="mt-4 flex flex-wrap items-end gap-x-6 gap-y-2">
        <ScoreFigure score={readiness(sim).score} label="Simulated readiness" />
        <p className="pb-2 text-sm text-muted-foreground">
          Saved score stays {real}. {changed} change{changed === 1 ? "" : "s"} simulated.
        </p>
      </div>
      <div className="mt-3 grid gap-4">
        <Verdict items={sim} />
        <p className="text-sm">
          <span className="text-muted-foreground">Next action: </span>
          {next
            ? `Add proof for ${next.id} to gain ${next.gain} point${next.gain === 1 ? "" : "s"}.`
            : "Nothing left to fix."}
        </p>
      </div>
      <ul className="mt-4 grid gap-2">
        {sim.map((i) => (
          <li
            key={i.id}
            className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2"
          >
            <span className="text-sm">
              <Id>{i.id}</Id> <span className="text-muted-foreground">{i.level}</span>
            </span>
            <span role="group" aria-label={`Simulate ${i.id}`} className="flex border border-input">
              {STATUSES.map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={i.status === s}
                  onClick={() => setOver({ ...over, [i.id]: s })}
                  className={cn(
                    "min-h-9 cursor-pointer px-2 text-sm",
                    i.status === s
                      ? "bg-foreground font-medium text-background"
                      : "hover:bg-highlight",
                  )}
                >
                  {s}
                </button>
              ))}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The compliance matrix. `focus` limits the rows; `side` hides the score column (used in the tour). */
export function Matrix({
  bidId,
  focus,
  side = true,
}: {
  bidId: string;
  focus?: string[];
  side?: boolean;
}) {
  const { state } = useDemo();
  const v = viewBid(state, bidId);
  const [adding, setAdding] = useState<ReqView | null>(null);
  const [sim, setSim] = useState(false);
  if (!v) return <Empty title="Bid not found" />;
  const rows = focus ? v.reqs.filter((r) => focus.includes(r.id)) : v.reqs;
  const readOnly = ["Submitted", "Won", "Lost"].includes(v.bid.stage);
  const actions = topActions(v.scored);
  const table = (
    <div className="min-w-0">
      <div
        className={cn("label-serif hidden border-t-4 border-foreground py-2 text-base", COLS)}
        aria-hidden
      >
        <span>Requirement</span>
        <span>Proof Line</span>
        <span>Evidence</span>
        <span>Status</span>
        <span>Owner</span>
      </div>
      {rows.length === 0 ? (
        <Empty title="No requirements yet">Create the bid from a document to extract them.</Empty>
      ) : (
        <ul className="border-b border-border md:border-t-0">
          {rows.map((r) => (
            <Row key={r.key} r={r} readOnly={readOnly} onAdd={() => setAdding(r)} />
          ))}
        </ul>
      )}
      {focus && (
        <p className="mt-3 text-sm text-muted-foreground">
          Showing {rows.length} of {v.reqs.length} requirements.
        </p>
      )}
      <EvidenceForm open={!!adding} onClose={() => setAdding(null)} req={adding} />
    </div>
  );
  if (!side) return table;
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
      {table}
      <aside className="grid content-start gap-6">
        {sim ? (
          <Simulator items={v.scored} onClose={() => setSim(false)} />
        ) : (
          <>
            <div className="border-t-4 border-foreground pt-3">
              <ScoreFigure score={v.score} />
              <div className="mt-3">
                <Verdict items={v.scored} />
              </div>
            </div>
            <div className="border-t border-border pt-3">
              <p className="label-serif">Score arithmetic</p>
              <Arithmetic items={v.scored} />
            </div>
            <div className="border-t border-border pt-3">
              <p className="label-serif">Top actions by points</p>
              {actions.length === 0 ? (
                <p className="text-sm">Every requirement is Covered.</p>
              ) : (
                <ol className="mt-1 grid gap-2">
                  {actions.map((a) => {
                    const r = v.reqs.find((x) => x.id === a.id);
                    return (
                      <li key={a.id} className="flex items-center justify-between gap-2 text-sm">
                        <span>
                          <Id>{a.id}</Id>{" "}
                          {a.status === "Gap" ? "Add proof" : "Replace expired proof"}
                        </span>
                        <button
                          type="button"
                          disabled={readOnly || !r}
                          className={btn("line", true)}
                          onClick={() => r && setAdding(r)}
                        >
                          +{a.gain} points
                        </button>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>
            <button type="button" className={btn("ink")} onClick={() => setSim(true)}>
              <FlaskConical className="size-4" aria-hidden />
              Open What-if Simulator
            </button>
          </>
        )}
      </aside>
    </div>
  );
}
