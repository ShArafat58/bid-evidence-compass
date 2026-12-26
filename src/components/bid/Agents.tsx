import { useServerFn } from "@tanstack/react-start";
import { Bot, ChevronDown, Hand, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { btn, Empty, ProofLine } from "@/components/site/kit";
import {
  adoptDraft,
  clearMemory,
  decideSuggestion,
  recordDecision,
  saveRun,
  setAi,
} from "@/lib/actions";
import { runAi, runRules } from "@/lib/agents";
import { askAi } from "@/lib/ai.functions";
import { viewBid } from "@/lib/rules";
import { useDemo } from "@/lib/store";
import type { AgentStep, Choice, Mode } from "@/lib/types";
import { cn } from "@/lib/utils";

const AI_TIMEOUT = 20_000;
const AI_COOLDOWN = 30_000;
const AI_MAX = 5;
let aiCalls = 0;
let aiLast = 0;

function Step({ s, bidId, last }: { s: AgentStep; bidId: string; last: boolean }) {
  const { state, apply } = useDemo();
  const [src, setSrc] = useState(false);
  const [showDraft, setShowDraft] = useState(false);
  const mem = state.memory[bidId];
  const bid = state.bids.find((b) => b.id === bidId);
  const decided = s.suggestion
    ? mem?.accepted.includes(s.suggestion)
      ? "Accepted"
      : mem?.rejected.includes(s.suggestion)
        ? "Rejected"
        : null
    : null;
  const reviewer = s.agent === "Red-Team Reviewer";
  return (
    <li className="step-in relative grid gap-2 pb-8 pl-8">
      <span
        className={cn(
          "absolute top-1.5 left-0 size-3 rounded-full border-[3px]",
          s.stop ? "border-primary bg-primary" : "border-foreground bg-background",
        )}
        aria-hidden
      />
      {!last && (
        <span
          className="absolute top-5 bottom-0 left-[5px] w-0 border-l-2 border-coral"
          aria-hidden
        />
      )}
      <p className="flex flex-wrap items-baseline gap-x-3">
        <span className="text-lg font-extrabold">{s.agent}</span>
        <span className="id-mono">{s.id}</span>
        <span className="label-serif text-base">{s.mode}</span>
        {s.severity && (
          <span
            className={cn(
              "text-sm font-medium",
              s.severity === "High"
                ? "text-gap"
                : s.severity === "Medium"
                  ? "text-partial"
                  : "text-muted-foreground",
            )}
          >
            Severity: {s.severity}
          </span>
        )}
      </p>
      <dl className="grid gap-x-4 gap-y-1 sm:grid-cols-[72px_minmax(0,1fr)]">
        <dt className="text-sm text-muted-foreground">Read</dt>
        <dd className="text-sm">{s.read}</dd>
        <dt className="text-sm text-muted-foreground">Found</dt>
        <dd className={cn(s.stop && "text-lg font-extrabold")}>{s.found}</dd>
        <dt className="text-sm text-muted-foreground">{reviewer ? "Fix" : "Why"}</dt>
        <dd className="text-sm">{s.why.replace(/^Fix: /, "")}</dd>
      </dl>
      {s.line && <ProofLine status={s.line} className="max-w-56" />}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <span className="text-muted-foreground">Confidence {s.confidence}%</span>
        {s.source && (
          <button
            type="button"
            className={btn("quiet", true)}
            aria-expanded={src}
            onClick={() => setSrc(!src)}
          >
            Source: {s.source.label}
            <ChevronDown className={cn("size-4", src && "rotate-180")} aria-hidden />
          </button>
        )}
      </div>
      {src && s.source && (
        <blockquote className="border-l-4 border-coral bg-card px-3 py-2 text-sm">
          <mark>{s.source.quote}</mark>
        </blockquote>
      )}
      {s.suggestion &&
        (decided ? (
          <p className="text-sm font-medium">{decided} by you. Saved in agent memory.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={btn("primary", true)}
              onClick={() =>
                apply((x) => decideSuggestion(x, bidId, s.suggestion ?? "", true)) &&
                toast.success("Requirement added as optional.")
              }
            >
              Accept suggestion
            </button>
            <button
              type="button"
              className={btn("line", true)}
              onClick={() => apply((x) => decideSuggestion(x, bidId, s.suggestion ?? "", false))}
            >
              Reject
            </button>
          </div>
        ))}
      {s.draft && (
        <div className="grid gap-2">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={btn("primary", true)}
              onClick={() =>
                apply((x) => adoptDraft(x, bidId, s.draft ?? [], s.mode)) &&
                toast.success("Draft saved. Open the Draft tab to edit it.")
              }
            >
              Use this draft
            </button>
            <button
              type="button"
              className={btn("line", true)}
              aria-expanded={showDraft}
              onClick={() => setShowDraft(!showDraft)}
            >
              {showDraft ? "Hide the five sections" : "Read the five sections"}
            </button>
          </div>
          {showDraft && (
            <div className="grid gap-3 border border-border bg-card p-3 text-sm">
              {s.draft.map((d) => (
                <div key={d.title}>
                  <p className="font-medium">{d.title}</p>
                  <p>{d.text}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      {s.stop && (
        <div className="border border-foreground bg-card p-3">
          <p className="flex items-center gap-2 font-medium">
            <Hand className="size-4" aria-hidden />
            The agents have stopped. A person records the decision.
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {(["Bid", "Review", "No-bid"] as Choice[]).map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={bid?.decision?.choice === c}
                className={btn(bid?.decision?.choice === c ? "ink" : "line", true)}
                onClick={() =>
                  apply((x) => recordDecision(x, bidId, c)) &&
                  toast.success(`Decision recorded: ${c}.`)
                }
              >
                {c}
              </button>
            ))}
          </div>
          {bid?.decision && (
            <p className="mt-2 text-sm">
              Recorded: {bid.decision.choice}, by {bid.decision.by}.
            </p>
          )}
        </div>
      )}
    </li>
  );
}

/** Live Agent Theatre: an Orchestrator and three specialists, in sequence, stopping for a human. */
export function Agents({ bidId, fast = false }: { bidId: string; fast?: boolean }) {
  const { state, apply, sandbox } = useDemo();
  const ask = useServerFn(askAi);
  const v = viewBid(state, bidId);
  const last = [...state.runs].reverse().find((r) => r.bidId === bidId);
  const [steps, setSteps] = useState<AgentStep[]>(last?.steps ?? []);
  const [shown, setShown] = useState(last?.steps.length ?? 0);
  const [busy, setBusy] = useState(false);
  const [useAi, setUseAi] = useState(false);
  const [consent, setConsent] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => () => void (timer.current && clearInterval(timer.current)), []);
  useEffect(() => {
    if (!busy && last && steps.length === 0) {
      setSteps(last.steps);
      setShown(last.steps.length);
    }
  }, [last, busy, steps.length]);
  if (!v) return <Empty title="Bid not found" />;
  const mem = state.memory[bidId];
  const running = busy || shown < steps.length;

  const play = (all: AgentStep[], mode: Mode) => {
    setSteps(all);
    setBusy(false);
    apply((s) =>
      saveRun(s, { id: `RUN-${s.runs.length + 1}`, bidId, at: Date.now(), mode, steps: all }),
    );
    const still =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still) return setShown(all.length);
    setShown(1);
    if (timer.current) clearInterval(timer.current);
    timer.current = setInterval(
      () =>
        setShown((n) => {
          if (n + 1 >= all.length && timer.current) clearInterval(timer.current);
          return Math.min(all.length, n + 1);
        }),
      fast ? 450 : 800,
    );
  };
  const run = async () => {
    setBusy(true);
    setSteps([]);
    setShown(0);
    if (!(useAi && state.ai.enabled && state.ai.consent && !sandbox))
      return play(runRules(state, bidId), "Rules mode");
    const now = Date.now();
    if (aiCalls >= AI_MAX || now - aiLast < AI_COOLDOWN) {
      toast.message(
        aiCalls >= AI_MAX
          ? "AI call limit reached for this visit. Showing Rules mode."
          : "Wait 30 seconds between AI runs. Showing Rules mode.",
      );
      return play(runRules(state, bidId), "Rules mode");
    }
    aiCalls++;
    aiLast = now;
    const input = {
      rfp: v.bid.rfpText.slice(0, 8000),
      requirements: v.reqs
        .slice(0, 60)
        .map((r) => ({ id: r.id, text: r.text.slice(0, 600), level: r.level, status: r.status })),
      evidence: state.evidence
        .slice(0, 60)
        .map((e) => ({ id: e.id, title: e.title.slice(0, 200), excerpt: e.excerpt.slice(0, 800) })),
    };
    try {
      const res = await Promise.race([
        ask({ data: input }),
        new Promise<null>((r) => setTimeout(() => r(null), AI_TIMEOUT)),
      ]);
      const ai = res && res.ok ? runAi(state, bidId, res.out) : null;
      if (ai) return play(ai, "AI");
      toast.message(
        `${res === null ? "AI took over 20 seconds." : res.ok ? "The AI answer did not pass validation." : res.error} Showing Rules mode.`,
      );
    } catch {
      toast.message("AI could not be reached. Showing Rules mode.");
    }
    play(runRules(state, bidId), "Rules mode");
  };
  const toggleAi = (on: boolean) => {
    if (!on) return setUseAi(false);
    if (!state.ai.enabled)
      return void toast.error("AI mode is turned off by the Admin. Rules mode is used.");
    if (!state.ai.consent) return setConsent(true);
    setUseAi(true);
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-4 border-t-4 border-foreground pt-4">
          <button type="button" className={btn("primary")} onClick={run} disabled={running}>
            <Play className="size-4" aria-hidden />
            {running
              ? "Agents are working…"
              : steps.length
                ? "Run the agents again"
                : "Run the agents"}
          </button>
          {!sandbox && (
            <label className="flex items-center gap-2 text-sm font-medium">
              <Switch checked={useAi} onCheckedChange={toggleAi} aria-label="Use AI" />
              Use AI
            </label>
          )}
          <p className="text-sm text-muted-foreground">
            Mode:{" "}
            <span className="font-medium text-foreground">
              {useAi ? "AI, with Rules mode as the fallback" : "Rules mode"}
            </span>
          </p>
        </div>
        <p className="mt-3 max-w-2xl text-sm text-muted-foreground">
          Orchestrator, Requirement Scout, Proposal Writer and Red-Team Reviewer work in sequence.
          Their knowledge is only this RFP text and the evidence library. They prepare; they never
          approve or edit the saved draft.
        </p>
        <div className="mt-6" aria-live="polite" aria-busy={running}>
          {busy && steps.length === 0 && (
            <p className="flex items-center gap-2 text-muted-foreground" role="status">
              <Bot className="size-4" aria-hidden />
              Waiting for the AI answer, up to 20 seconds. Rules mode takes over after that.
            </p>
          )}
          {!busy && steps.length === 0 && (
            <Empty title="No run yet">
              Press "Run the agents". Each step shows what was read, what was found, why, and a
              source you can open.
            </Empty>
          )}
          <ol>
            {steps.slice(0, shown).map((s, i) => (
              <Step key={`${s.id}-${s.found}`} s={s} bidId={bidId} last={i === steps.length - 1} />
            ))}
          </ol>
          {running && steps.length > 0 && (
            <p className="pl-8 text-sm text-muted-foreground">
              Step {shown} of {steps.length}…
            </p>
          )}
        </div>
      </div>
      <aside className="grid content-start gap-6">
        <section className="border-t-4 border-foreground pt-3">
          <h3 className="text-xl">What the agents remember</h3>
          {!mem || (mem.accepted.length === 0 && mem.rejected.length === 0 && !mem.decision) ? (
            <p className="mt-2 text-sm text-muted-foreground">
              Nothing yet. Accepted and rejected suggestions and your decision are saved for this
              bid and used in later runs.
            </p>
          ) : (
            <dl className="mt-2 grid gap-2 text-sm">
              <dt className="font-medium">Accepted suggestions</dt>
              <dd>
                {mem.accepted.length ? (
                  <ul className="list-disc pl-5">
                    {mem.accepted.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                ) : (
                  "None"
                )}
              </dd>
              <dt className="font-medium">Rejected suggestions</dt>
              <dd>
                {mem.rejected.length ? (
                  <ul className="list-disc pl-5">
                    {mem.rejected.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                ) : (
                  "None"
                )}
              </dd>
              <dt className="font-medium">Bid decision</dt>
              <dd>{mem.decision ?? "Not recorded"}</dd>
            </dl>
          )}
          <button
            type="button"
            className={cn(btn("line", true), "mt-3")}
            disabled={!mem}
            onClick={() =>
              apply((s) => clearMemory(s, bidId)) && toast.success("Agent memory cleared.")
            }
          >
            Clear
          </button>
        </section>
        <section className="border-t border-border pt-3 text-sm">
          <p className="label-serif">Run record</p>
          <p className="mt-1">
            {state.runs.filter((r) => r.bidId === bidId).length} run
            {state.runs.filter((r) => r.bidId === bidId).length === 1 ? "" : "s"} recorded for this
            bid.
            {last && ` Last run: ${last.mode}, ${last.steps.length} steps.`}
          </p>
        </section>
      </aside>
      <Dialog open={consent} onOpenChange={setConsent}>
        <DialogContent className="rounded-sm border-foreground bg-card sm:rounded-sm">
          <DialogHeader>
            <DialogTitle className="text-xl">Send this bid's text to AI?</DialogTitle>
            <DialogDescription className="text-base text-muted-foreground">
              Rules mode needs no network. AI mode sends text out of your browser.
            </DialogDescription>
          </DialogHeader>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            <li>
              Sent: the RFP text, the requirement texts with their status, and the evidence titles
              and excerpts. At most 12,000 characters.
            </li>
            <li>Not sent: member names, comments, the audit log and your saved draft.</li>
            <li>
              It goes to this app's server and from there to Lovable's built-in AI. The key never
              reaches your browser.
            </li>
            <li>
              The answer is validated. Status, score and approval are still calculated by code.
            </li>
            <li>If AI fails or takes over 20 seconds, Rules mode is used.</li>
          </ul>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              className={btn("primary")}
              onClick={() => {
                apply((s) => setAi(s, { consent: true }));
                setUseAi(true);
                setConsent(false);
              }}
            >
              I agree, use AI
            </button>
            <button type="button" className={btn("line")} onClick={() => setConsent(false)}>
              Stay in Rules mode
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
