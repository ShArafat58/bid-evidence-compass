import { Link } from "@tanstack/react-router";
import { useNavigate } from "@tanstack/react-router";
import { btn, Empty } from "@/components/site/kit";
import { dueDate, dueLabel, inZone, todayOf } from "@/lib/rules";
import { resetSaved, useDemo, useHydrated } from "@/lib/store";
import type { Bid } from "@/lib/types";

/** Deadline in the buyer's and the viewer's time zones. Absolute times appear once the browser has loaded. */
export function Deadline({ bid, compact = false }: { bid: Bid; compact?: boolean }) {
  const { state } = useDemo();
  const hydrated = useHydrated();
  const d = dueDate(state, bid.dueOffset);
  return (
    <span>
      <span className="font-medium">{dueLabel(bid.dueOffset, todayOf(state))}</span>
      {hydrated && state.firstVisit != null && (
        <span className="block text-sm text-muted-foreground">
          Buyer time: {inZone(d, bid.tz)}
          {!compact && <br />}
          {compact ? " · " : ""}Your time: {inZone(d)}
        </span>
      )}
    </span>
  );
}
export function MissingBid({ id }: { id: string }) {
  const nav = useNavigate();
  return (
    <Empty title={`Bid ${id} is not in your saved data`}>
      <p>
        It may have been removed by a delete or reset. Restore the sample bids or open the
        workspace.
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          className={btn("primary")}
          onClick={() => {
            resetSaved();
            void nav({ to: "/app" });
          }}
        >
          Reset demo data
        </button>
        <Link to="/app" className={btn("line")}>
          Open the workspace
        </Link>
      </div>
    </Empty>
  );
}
export function AppNav() {
  const item = "border-b-4 border-transparent py-2 font-medium hover:text-primary";
  const active = { className: "border-b-4 !border-coral" };
  return (
    <nav aria-label="Workspace" className="mt-6 flex flex-wrap gap-x-6 border-b border-border">
      <Link to="/app" activeOptions={{ exact: true }} className={item} activeProps={active}>
        Bids
      </Link>
      <Link to="/app/new" className={item} activeProps={active}>
        New bid
      </Link>
      <Link to="/app/pipeline" className={item} activeProps={active}>
        Pipeline
      </Link>
      <Link to="/app/evidence" className={item} activeProps={active}>
        Evidence library
      </Link>
    </nav>
  );
}
