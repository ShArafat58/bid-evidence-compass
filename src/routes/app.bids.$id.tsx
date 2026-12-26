import { createFileRoute, Link } from "@tanstack/react-router";
import { Agents } from "@/components/bid/Agents";
import { Approval } from "@/components/bid/Approval";
import { AppNav, Deadline, MissingBid } from "@/components/bid/Bits";
import { Draft } from "@/components/bid/Draft";
import { Matrix } from "@/components/bid/Matrix";
import { Id } from "@/components/site/kit";
import { money, viewBid } from "@/lib/rules";
import { seo } from "@/lib/seo";
import { useDemo } from "@/lib/store";
import { cn } from "@/lib/utils";

const TABS = ["matrix", "agents", "draft", "approval"] as const;

export const Route = createFileRoute("/app/bids/$id")({
  validateSearch: (search: Record<string, unknown>): { tab?: string } =>
    typeof search["tab"] === "string" ? { tab: search["tab"] } : {},
  head: ({ params }) =>
    seo(
      `${params.id} bid workspace`,
      `Compliance matrix, agents, cited draft and approval for bid ${params.id}.`,
    ),
  component: BidPage,
});

function BidPage() {
  const { id } = Route.useParams();
  const search = Route.useSearch();
  const tab = TABS.find((t) => t === search.tab) ?? "matrix";
  const { state } = useDemo();
  const v = viewBid(state, id);
  return (
    <main id="main" className="mx-auto max-w-7xl px-4 pt-8 pb-20 md:px-8">
      <p className="label-serif">Bid workspace · {state.role} view</p>
      {!v ? (
        <div className="mt-6">
          <MissingBid id={id} />
        </div>
      ) : (
        <>
          <div className="mt-2 grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
            <div>
              <h1 className="title">{v.bid.title}</h1>
              <p className="mt-3 text-lg">
                <Id>{v.bid.id}</Id> · {v.bid.buyer}, {v.bid.country}
              </p>
            </div>
            <dl className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm sm:grid-cols-4 lg:text-right">
              <div>
                <dt className="text-muted-foreground">Value</dt>
                <dd className="font-medium">{money(v.bid.amount, v.bid.currency)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Stage</dt>
                <dd className="font-medium">{v.bid.stage}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Readiness</dt>
                <dd className="font-medium">{v.score} / 100</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Unsupported claims</dt>
                <dd className="font-medium">{v.unsupported}</dd>
              </div>
            </dl>
          </div>
          <p className="mt-3">
            <Deadline bid={v.bid} compact />
          </p>
          <nav
            aria-label="Bid sections"
            className="mt-6 flex flex-wrap gap-x-6 border-b border-border"
          >
            {TABS.map((t) => (
              <Link
                key={t}
                to="/app/bids/$id"
                params={{ id }}
                search={{ tab: t }}
                aria-current={t === tab ? "page" : undefined}
                className={cn(
                  "border-b-4 py-2 text-lg font-medium capitalize hover:text-primary",
                  t === tab ? "border-coral" : "border-transparent",
                )}
              >
                {t}
              </Link>
            ))}
          </nav>
          <div className="mt-8">
            {tab === "matrix" && <Matrix bidId={id} />}
            {tab === "agents" && <Agents bidId={id} key={id} />}
            {tab === "draft" && <Draft bidId={id} />}
            {tab === "approval" && <Approval bidId={id} />}
          </div>
        </>
      )}
      <AppNav />
    </main>
  );
}
