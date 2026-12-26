import { createFileRoute, Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { AppNav, Deadline } from "@/components/bid/Bits";
import { btn, Empty, Id, Page } from "@/components/site/kit";
import { money, topActions, viewBid } from "@/lib/rules";
import { COMPANY } from "@/lib/seed";
import { seo } from "@/lib/seo";
import { resetSaved, useDemo } from "@/lib/store";

export const Route = createFileRoute("/app/")({
  head: () => seo("Workspace", "Deadlines, readiness and the biggest gap for each bid."),
  component: Dashboard,
});

function Dashboard() {
  const { state } = useDemo();
  return (
    <Page
      wide
      label={`${COMPANY} · ${state.role} view`}
      title="Bids"
      lede="Deadline, readiness and the biggest gap for each bid. Open one to work on its proof."
    >
      <AppNav />
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {state.bids.length} bids. Synthetic demo data.
        </p>
        <Link to="/app/new" className={btn("primary")}>
          <Plus className="size-4" aria-hidden />
          Start new bid
        </Link>
      </div>
      {state.bids.length === 0 ? (
        <div className="mt-6">
          <Empty title="No bids in your saved data">
            <p>Start a new bid, or restore the three sample bids.</p>
            <button type="button" className={`${btn("line")} mt-3`} onClick={() => resetSaved()}>
              Reset demo data
            </button>
          </Empty>
        </div>
      ) : (
        <ul className="mt-6 border-t-4 border-foreground">
          {state.bids.map((b) => {
            const v = viewBid(state, b.id);
            if (!v) return null;
            const gap = topActions(v.scored, 1)[0];
            const req = v.reqs.find((r) => r.id === gap?.id);
            return (
              <li
                key={b.id}
                className="grid gap-4 border-b border-border py-5 md:grid-cols-[minmax(0,2fr)_minmax(0,1.3fr)_110px_minmax(0,1.6fr)] md:gap-6"
              >
                <div className="min-w-0">
                  <p className="text-sm">
                    <Id>{b.id}</Id> · {b.stage}
                  </p>
                  <h2 className="mt-1 text-xl">
                    <Link
                      to="/app/bids/$id"
                      params={{ id: b.id }}
                      search={{ tab: "matrix" }}
                      className="hover:text-primary hover:underline"
                    >
                      {b.title}
                    </Link>
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {b.buyer}, {b.country} · {money(b.amount, b.currency)}
                  </p>
                </div>
                <div className="text-sm">
                  <p className="text-muted-foreground md:hidden">Deadline</p>
                  <Deadline bid={b} />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Readiness</p>
                  <p className="text-2xl font-extrabold">{v.score}</p>
                </div>
                <div className="text-sm">
                  <p className="text-muted-foreground">Biggest gap</p>
                  {gap && req ? (
                    <p>
                      <Id>{gap.id}</Id> {req.status}: {req.text}{" "}
                      <span className="font-medium">Worth {gap.gain} points.</span>
                    </p>
                  ) : (
                    <p>None. Every requirement is Covered.</p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Page>
  );
}
