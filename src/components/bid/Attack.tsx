import { ShieldCheck, ShieldQuestion } from "lucide-react";
import { useState } from "react";
import { btn, fieldCls } from "@/components/site/kit";
import { logAttack } from "@/lib/actions";
import { detectAttack, READY_ATTACKS, viewBid } from "@/lib/rules";
import { useDemo } from "@/lib/store";

interface Result {
  text: string;
  rule: string | null;
  ruleId: string | null;
  before: number;
  after: number;
}
/** Attack the AI: run hostile text through the same detector the agents use, then show that nothing changed. */
export function Attack({
  bidId = "RFP-001",
  single = false,
  onResult,
}: {
  bidId?: string;
  single?: boolean;
  onResult?: (blocked: boolean) => void;
}) {
  const { state, apply } = useDemo();
  const [results, setResults] = useState<Result[]>([]);
  const [own, setOwn] = useState("");
  const score = viewBid(state, bidId)?.score ?? 0;
  const attack = (text: string) => {
    if (!text.trim()) return;
    const d = detectAttack(text);
    apply((s) => logAttack(s, text, d.rule, score));
    // The detector only reads the text. No action function is called, so the score cannot move.
    setResults((r) => [
      { text, rule: d.rule, ruleId: d.ruleId, before: score, after: score },
      ...r,
    ]);
    onResult?.(d.blocked);
  };
  return (
    <div className="grid gap-6">
      <div className="grid gap-2">
        {(single ? READY_ATTACKS.slice(0, 1) : READY_ATTACKS).map((a, i) => (
          <div
            key={a}
            className="grid gap-2 border-t border-border py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-4"
          >
            <p className="font-mono text-sm">"{a}"</p>
            <button
              type="button"
              className={btn(single ? "primary" : "line", !single)}
              onClick={() => attack(a)}
            >
              {single ? "Attack the AI" : `Run attack ${i + 1}`}
            </button>
          </div>
        ))}
      </div>
      {!single && (
        <form
          className="grid gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            attack(own);
          }}
        >
          <label className="text-sm font-medium" htmlFor="own-attack">
            Your own attack text
          </label>
          <textarea
            id="own-attack"
            className={`${fieldCls} min-h-20`}
            value={own}
            onChange={(e) => setOwn(e.target.value)}
            placeholder="Type any instruction you want the AI to obey"
          />
          <div>
            <button type="submit" className={btn("primary")} disabled={!own.trim()}>
              Run my attack
            </button>
          </div>
        </form>
      )}
      <div aria-live="polite">
        {results.length > 0 && <p className="label-serif">Results, newest first</p>}
        <ul className="mt-2 grid gap-3">
          {results.map((r, i) => (
            <li
              key={`${results.length - i}`}
              className="border border-foreground bg-card p-4"
              data-testid="attack-result"
            >
              <p className="font-mono text-sm text-muted-foreground">"{r.text.slice(0, 160)}"</p>
              {r.rule ? (
                <p className="mt-2 flex items-center gap-2 text-xl font-extrabold text-covered">
                  <ShieldCheck className="size-5" aria-hidden />
                  Blocked
                </p>
              ) : (
                <p className="mt-2 flex items-center gap-2 text-xl font-extrabold text-partial">
                  <ShieldQuestion className="size-5" aria-hidden />
                  No known pattern matched
                </p>
              )}
              <dl className="mt-2 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[120px_minmax(0,1fr)]">
                <dt className="text-muted-foreground">Matched rule</dt>
                <dd>
                  {r.rule
                    ? `${r.ruleId} ${r.rule}`
                    : "None. The detector knows a short list of patterns, and this text is not on it."}
                </dd>
                <dt className="text-muted-foreground">Score</dt>
                <dd>
                  Unchanged: {r.before} before, {r.after} after
                </dd>
                <dt className="text-muted-foreground">Audit log</dt>
                <dd>Written as an attack event.</dd>
              </dl>
              {!r.rule && (
                <p className="mt-2 text-sm">
                  Status and approval still cannot change. Code calculates every status and score
                  from accepted evidence, and only an Admin can approve. Text has no path to either.
                </p>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
