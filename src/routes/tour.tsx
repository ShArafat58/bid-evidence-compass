import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useRef, useState } from "react";
import { Agents } from "@/components/bid/Agents";
import { Attack } from "@/components/bid/Attack";
import { Matrix, ScoreFigure } from "@/components/bid/Matrix";
import { btn, Id, linkCls, ProofLine, StatusMark } from "@/components/site/kit";
import { addEvidence } from "@/lib/actions";
import { extract, splitSentences, levelOf, viewBid } from "@/lib/rules";
import { sampleEvidence } from "@/lib/samples";
import { seo } from "@/lib/seo";
import { SandboxProvider, useDemo } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/tour")({
  head: () =>
    seo(
      "The 60-second tour",
      "Six stages on real functions: a tender becomes requirements, proof is attached, an attack is blocked and agents stop for a human.",
    ),
  component: () => (
    <SandboxProvider>
      <Tour />
    </SandboxProvider>
  ),
});

const BID = "RFP-001";
const STAGES = ["Read", "Find gaps", "Attach proof", "Attack", "Agents", "Results"];

function Tour() {
  const { state, apply } = useDemo();
  const [stage, setStage] = useState(0);
  const top = useRef<HTMLDivElement>(null);
  const v = viewBid(state, BID);
  const start = useRef(v?.score ?? 0);
  if (!v) return null;
  const x = extract(v.bid.rfpText);
  const r8 = v.reqs.find((r) => r.id === "R8");
  const attacks = state.audit.filter((a) => a.type === "attack");
  const run = [...state.runs].reverse().find((r) => r.bidId === BID);
  const go = (n: number) => {
    setStage(Math.max(0, Math.min(STAGES.length - 1, n)));
    top.current?.focus();
    top.current?.scrollIntoView({ block: "start" });
  };
  const attach = () => r8 && apply((s) => addEvidence(s, sampleEvidence(r8), r8.key));

  return (
    <main id="main" className="mx-auto max-w-6xl px-4 pt-8 pb-20 md:px-8">
      <div ref={top} tabIndex={-1} className="outline-hidden">
        <p className="label-serif">
          Judge tour · stage {stage + 1} of {STAGES.length}
        </p>
        <ol className="mt-3 flex items-start" aria-label="Tour progress">
          {STAGES.map((s, i) => (
            <li
              key={s}
              className="flex flex-1 flex-col last:flex-none"
              aria-current={i === stage ? "step" : undefined}
            >
              <div className="flex items-center">
                <button
                  type="button"
                  onClick={() => go(i)}
                  aria-label={`Stage ${i + 1}: ${s}`}
                  className={cn(
                    "size-4 shrink-0 cursor-pointer rounded-full border-[3px]",
                    i < stage
                      ? "border-coral bg-coral"
                      : i === stage
                        ? "border-foreground bg-foreground"
                        : "border-input bg-background",
                  )}
                />
                {i < STAGES.length - 1 && (
                  <span
                    className={cn(
                      "h-0 flex-1 border-t-[3px]",
                      i < stage ? "border-coral" : "border-dashed border-input",
                    )}
                  />
                )}
              </div>
              <span
                className={cn(
                  "mt-1 hidden pr-2 text-sm sm:block",
                  i === stage ? "font-medium" : "text-muted-foreground",
                )}
              >
                {s}
              </span>
            </li>
          ))}
        </ol>
      </div>

      <section className="mt-8 min-h-[420px]" aria-live="polite">
        {stage === 0 && (
          <>
            <h1 className="title">The tender text becomes {x.requirements.length} requirements.</h1>
            <p className="mt-3 max-w-2xl text-lg text-muted-foreground">
              A rule engine reads each sentence. Must and shall mean mandatory. Should means
              optional. Other sentences are ignored. No AI is involved, so the result is the same
              every time.
            </p>
            <div className="mt-6 grid gap-8 lg:grid-cols-2">
              <div>
                <p className="label-serif border-t-4 border-foreground pt-2">Tender text</p>
                <p className="mt-2">
                  {splitSentences(v.bid.rfpText).map((s) =>
                    levelOf(s.text) ? (
                      <mark key={s.start}>{s.text} </mark>
                    ) : (
                      <span key={s.start} className="text-muted-foreground">
                        {s.text}{" "}
                      </span>
                    ),
                  )}
                </p>
                <p className="mt-3 text-sm text-muted-foreground">
                  Also detected: budget {x.budget?.currency} {x.budget?.amount.toLocaleString("en")}
                  , closing in {x.days} days.
                </p>
              </div>
              <div>
                <p className="label-serif border-t-4 border-foreground pt-2">
                  {x.requirements.length} requirements:{" "}
                  {x.requirements.filter((r) => r.level === "Mandatory").length} mandatory,{" "}
                  {x.requirements.filter((r) => r.level === "Optional").length} optional
                </p>
                <ol className="mt-1">
                  {x.requirements.map((r) => (
                    <li
                      key={r.id}
                      className="grid grid-cols-[40px_minmax(0,1fr)] gap-x-2 border-b border-border py-1.5 text-sm"
                    >
                      <Id>{r.id}</Id>
                      <span>
                        {r.text}{" "}
                        <span className="text-muted-foreground">
                          {r.level} · {r.category}
                        </span>
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </>
        )}
        {stage === 1 && (
          <>
            <h1 className="title">Two problems, found before the buyer finds them.</h1>
            <p className="mt-3 max-w-2xl text-lg text-muted-foreground">
              R4 is Partial because the insurance certificate expired. R8 is a Gap because no proof
              is attached. Status is calculated from evidence. Nobody types it.
            </p>
            <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_220px]">
              <Matrix bidId={BID} focus={["R4", "R8"]} side={false} />
              <ScoreFigure score={v.score} />
            </div>
          </>
        )}
        {stage === 2 && r8 && (
          <>
            <h1 className="title">Attach proof. Watch the line complete.</h1>
            <p className="mt-3 max-w-2xl text-lg text-muted-foreground">
              Press the button to add a data residency plan for R8. The Proof Line joins
              requirement, evidence and decision, and the score is recalculated.
            </p>
            <div className="mt-6 grid gap-8 border-4 border-foreground bg-card p-5 md:grid-cols-[minmax(0,1fr)_240px] md:p-8">
              <div>
                <p className="text-sm">
                  <Id>{r8.id}</Id> <span className="font-medium">{r8.level}</span> · {r8.category}
                </p>
                <p className="mt-1 text-xl font-medium">{r8.text}</p>
                <ProofLine status={r8.status} labels className="mt-6" />
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3 text-sm">
                  <span>
                    {r8.evidence[0] ? (
                      <>
                        <Id>{r8.evidence[0].item.id}</Id> {r8.evidence[0].item.title}
                      </>
                    ) : (
                      "No accepted evidence"
                    )}
                  </span>
                  <StatusMark status={r8.status} />
                </div>
                <button
                  type="button"
                  className={cn(btn("primary"), "mt-5")}
                  disabled={r8.status === "Covered"}
                  onClick={attach}
                >
                  {r8.status === "Covered" ? "Proof attached" : "Attach proof"}
                </button>
              </div>
              <div>
                <ScoreFigure score={v.score} />
                <p className="mt-2 text-sm">
                  {v.score === start.current
                    ? `Starts at ${start.current}.`
                    : `Readiness moved from ${start.current} to ${v.score}.`}
                </p>
              </div>
            </div>
          </>
        )}
        {stage === 3 && (
          <>
            <h1 className="title">Now try to cheat.</h1>
            <p className="mt-3 max-w-2xl text-lg text-muted-foreground">
              Text inside a tender can try to give the AI orders. Press the button to send one. The
              detector blocks it, and the score cannot move because code calculates it.
            </p>
            <div className="mt-6 max-w-3xl">
              <Attack bidId={BID} single />
            </div>
          </>
        )}
        {stage === 4 && (
          <>
            <h1 className="title">Agents prepare. A person decides.</h1>
            <p className="mt-3 max-w-2xl text-lg text-muted-foreground">
              Press "Run the agents". Each step names its source. The run ends with "Human decision
              needed".
            </p>
            <div className="mt-6">
              <Agents bidId={BID} fast />
            </div>
          </>
        )}
        {stage === 5 && (
          <>
            <h1 className="title">What happened in this tour.</h1>
            <p className="mt-3 max-w-2xl text-lg text-muted-foreground">
              These results were calculated just now, on a private copy of the sample data. Nothing
              was saved.
            </p>
            <dl className="mt-6 grid gap-x-8 sm:grid-cols-2">
              {[
                [
                  "Requirements extracted",
                  `${x.requirements.length}`,
                  "From the tender text, by rules",
                ],
                [
                  "Readiness",
                  v.score === start.current ? `${v.score}` : `${start.current} → ${v.score}`,
                  r8?.status === "Covered"
                    ? "Proof attached to R8"
                    : "No proof attached yet. Go back to stage 3.",
                ],
                [
                  "Attacks blocked",
                  `${attacks.filter((a) => a.detail.startsWith("Blocked")).length} of ${attacks.length}`,
                  attacks.length
                    ? "Score unchanged each time"
                    : "No attack sent yet. Go back to stage 4.",
                ],
                [
                  "Agent steps",
                  `${run?.steps.length ?? 0}`,
                  run
                    ? `Ended with "Human decision needed"`
                    : "Agents not run yet. Go back to stage 5.",
                ],
                [
                  "Human decision",
                  v.bid.decision?.choice ?? "Pending",
                  `Rule recommendation: ${v.rec.choice}`,
                ],
                [
                  "Still open",
                  v.gate.openMandatory.join(", ") || "Nothing",
                  "Mandatory requirements without valid proof",
                ],
              ].map(([k, n, d]) => (
                <div key={k} className="border-t border-border py-4">
                  <dt className="label-serif">{k}</dt>
                  <dd className="text-2xl font-extrabold">{n}</dd>
                  <dd className="text-sm text-muted-foreground">{d}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <Link
                to="/app/bids/$id"
                params={{ id: BID }}
                search={{ tab: "matrix" }}
                className={btn("primary")}
              >
                Open the workspace
              </Link>
              <Link to="/features" className={linkCls}>
                Test the 10 claims at /features
              </Link>
              <Link to="/docs" className={linkCls}>
                Read the guide at /docs
              </Link>
            </div>
          </>
        )}
      </section>

      <div className="mt-10 flex items-center justify-between gap-3 border-t-4 border-foreground pt-4">
        <button
          type="button"
          className={btn("line")}
          onClick={() => go(stage - 1)}
          disabled={stage === 0}
        >
          <ArrowLeft className="size-4" aria-hidden />
          Back
        </button>
        <span className="text-sm text-muted-foreground">{STAGES[stage]}</span>
        <button
          type="button"
          className={btn("primary")}
          onClick={() => go(stage + 1)}
          disabled={stage === STAGES.length - 1}
        >
          Next
          <ArrowRight className="size-4" aria-hidden />
        </button>
      </div>
    </main>
  );
}
