import { createFileRoute, Link } from "@tanstack/react-router";
import { CircleX } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AppNav } from "@/components/bid/Bits";
import { btn, Choose, Id, Page } from "@/components/site/kit";
import { moveStage } from "@/lib/actions";
import { moveBlocked, viewBid } from "@/lib/rules";
import { seo } from "@/lib/seo";
import { useDemo } from "@/lib/store";
import { STAGES, type Bid, type Stage } from "@/lib/types";

export const Route = createFileRoute("/app/pipeline")({
  head: () =>
    seo(
      "Pipeline",
      "Bids by stage: Draft, In review, Approved, Submitted, Won and Lost. Moves respect the approval and submission rules.",
    ),
  component: Pipeline,
});

function Card({ bid }: { bid: Bid }) {
  const { state, apply } = useDemo();
  const v = viewBid(state, bid.id);
  const [to, setTo] = useState<Stage>(
    STAGES[(STAGES.indexOf(bid.stage) + 1) % STAGES.length] ?? "Draft",
  );
  const [why, setWhy] = useState("");
  if (!v) return null;
  const move = () => {
    const blocked = moveBlocked(v, to, state.role);
    if (blocked) return setWhy(blocked);
    setWhy("");
    if (apply((s) => moveStage(s, bid.id, to))) toast.success(`${bid.id} moved to ${to}.`);
  };
  return (
    <li className="border border-foreground bg-card p-3">
      <p className="text-sm">
        <Id>{bid.id}</Id> · readiness {v.score}
      </p>
      <Link
        to="/app/bids/$id"
        params={{ id: bid.id }}
        search={{ tab: "approval" }}
        className="mt-1 block font-medium hover:text-primary hover:underline"
      >
        {bid.title}
      </Link>
      <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2">
        <Choose
          label={`Move ${bid.id} to`}
          value={to}
          onChange={(s) => {
            setTo(s);
            setWhy("");
          }}
          options={STAGES.filter((s) => s !== bid.stage)}
        />
        <button type="button" className={btn("line", true)} onClick={move}>
          Move
        </button>
      </div>
      {why && (
        <p role="alert" className="mt-2 flex items-start gap-1.5 text-sm font-medium text-gap">
          <CircleX className="mt-0.5 size-4 shrink-0" aria-hidden />
          Not moved. {why}
        </p>
      )}
    </li>
  );
}

function Pipeline() {
  const { state } = useDemo();
  return (
    <Page
      wide
      label={`Pipeline · ${state.role} view`}
      title="Where every bid stands"
      lede="Moving a bid follows the same rules as the approval page. A bid cannot reach Approved without complete proof and an Admin, or Submitted without approval."
    >
      <AppNav />
      <div className="mt-8 grid gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {STAGES.map((stage) => {
          const bids = state.bids.filter((b) => b.stage === stage);
          return (
            <section key={stage} aria-label={stage} className="border-t-4 border-foreground pt-2">
              <h2 className="flex items-baseline justify-between text-xl">
                {stage} <span className="id-mono text-muted-foreground">{bids.length}</span>
              </h2>
              {bids.length === 0 ? (
                <p className="mt-3 text-sm text-muted-foreground">No bids in this stage.</p>
              ) : (
                <ul className="mt-3 grid gap-3">
                  {bids.map((b) => (
                    <Card key={`${b.id}-${b.stage}`} bid={b} />
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </Page>
  );
}
