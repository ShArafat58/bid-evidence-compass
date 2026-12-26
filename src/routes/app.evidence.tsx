import { createFileRoute } from "@tanstack/react-router";
import { CircleAlert, Plus } from "lucide-react";
import { useState } from "react";
import { AppNav } from "@/components/bid/Bits";
import { EvidenceForm } from "@/components/bid/EvidenceForm";
import { btn, Choose, Empty, fieldCls, Id, Page } from "@/components/site/kit";
import { evidenceState, expiryLabel, todayOf } from "@/lib/rules";
import { seo } from "@/lib/seo";
import { useDemo } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/evidence")({
  head: () =>
    seo(
      "Evidence library",
      "Search the proof your bids rely on, filter by type and see what has expired or expires soon.",
    ),
  component: Library,
});

function Library() {
  const { state } = useDemo();
  const [q, setQ] = useState("");
  const [type, setType] = useState("All types");
  const [open, setOpen] = useState(false);
  const today = todayOf(state);
  const types = ["All types", ...new Set(state.evidence.map((e) => e.type))];
  const list = state.evidence.filter(
    (e) =>
      (type === "All types" || e.type === type) &&
      `${e.id} ${e.title} ${e.excerpt}`.toLowerCase().includes(q.trim().toLowerCase()),
  );
  const warn = (off: number | null) => off != null && off - today <= 30;
  const expired = state.evidence.filter((e) => evidenceState(e, today) === "Expired").length;
  const soon = state.evidence.filter(
    (e) => warn(e.expiryOffset) && evidenceState(e, today) !== "Expired",
  ).length;
  return (
    <Page
      wide
      label="Evidence library"
      title="The proof behind every bid"
      lede="One library, shared by all bids. An item counts for a requirement only after a person accepts it there."
    >
      <AppNav />
      <div className="mt-6 grid gap-3 md:grid-cols-[minmax(0,1fr)_220px_auto] md:items-end">
        <label className="text-sm font-medium">
          Search evidence
          <input
            type="search"
            className={cn(fieldCls, "mt-1 font-normal")}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Title, ID or words in the excerpt"
          />
        </label>
        <Choose label="Type" value={type} onChange={setType} options={types} />
        <button type="button" className={btn("primary")} onClick={() => setOpen(true)}>
          <Plus className="size-4" aria-hidden />
          Add evidence
        </button>
      </div>
      <p className="mt-4 text-sm" role="status">
        Showing {list.length} of {state.evidence.length}.{" "}
        <span className={cn(expired > 0 && "font-medium text-gap")}>{expired} expired.</span>{" "}
        <span className={cn(soon > 0 && "font-medium text-partial")}>
          {soon} expiring within 30 days.
        </span>
      </p>
      {list.length === 0 ? (
        <div className="mt-6">
          <Empty title={state.evidence.length ? "No evidence matches" : "The library is empty"}>
            {state.evidence.length
              ? "Try fewer words or another type."
              : "Add your first item with the button above."}
          </Empty>
        </div>
      ) : (
        <ul className="mt-4 border-t-4 border-foreground">
          {list.map((e) => {
            const st = evidenceState(e, today);
            const used = state.links
              .filter((l) => l.evidenceId === e.id && l.accepted)
              .map((l) => l.reqKey.replace("/", " "));
            return (
              <li
                key={e.id}
                className="grid gap-2 border-b border-border py-4 md:grid-cols-[72px_minmax(0,1.2fr)_minmax(0,2.4fr)_minmax(0,1fr)] md:gap-6"
              >
                <Id>{e.id}</Id>
                <div>
                  <p className="font-medium">{e.title}</p>
                  <p className="text-sm text-muted-foreground">{e.type}</p>
                </div>
                <div>
                  <p>{e.excerpt}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {used.length ? `Proof for ${used.join(", ")}` : "Not linked to any requirement"}
                  </p>
                </div>
                <p
                  className={cn(
                    "text-sm",
                    st === "Expired"
                      ? "font-medium text-gap"
                      : warn(e.expiryOffset)
                        ? "font-medium text-partial"
                        : "text-muted-foreground",
                  )}
                >
                  {(st === "Expired" || warn(e.expiryOffset)) && (
                    <CircleAlert className="mr-1 inline size-4 align-text-bottom" aria-hidden />
                  )}
                  {st === "Expired" ? "Expired: " : warn(e.expiryOffset) ? "Warning: " : ""}
                  {expiryLabel(e, today)}
                </p>
              </li>
            );
          })}
        </ul>
      )}
      <EvidenceForm open={open} onClose={() => setOpen(false)} req={null} />
    </Page>
  );
}
