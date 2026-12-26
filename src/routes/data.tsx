import { createFileRoute } from "@tanstack/react-router";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { Block, btn, Page } from "@/components/site/kit";
import { deleteData, restoreData } from "@/lib/actions";
import { downloadText } from "@/lib/package";
import { VERSION } from "@/lib/seed";
import { seo } from "@/lib/seo";
import { resetSaved, storageWorks, useDemo, useHydrated } from "@/lib/store";
import type { State } from "@/lib/types";

export const Route = createFileRoute("/data")({
  head: () =>
    seo(
      "Data",
      "The data dictionary, how records relate, live record counts, retention, JSON export and delete with restore.",
    ),
  component: Data,
});

const DICT: { name: string; key: keyof State; fields: string; note: string }[] = [
  {
    name: "Bid",
    key: "bids",
    fields:
      "id, title, buyer, country, currency, amount, dueOffset, tz, stage, rfpText, approval, decision",
    note: "One tender, grant or RFP being answered.",
  },
  {
    name: "Requirement",
    key: "requirements",
    fields: "key, bidId, id, text, level, category, ownerId, source",
    note: "One thing the buyer asks for. Status is calculated, not stored.",
  },
  {
    name: "Evidence",
    key: "evidence",
    fields: "id, title, type, excerpt, expiryOffset, review",
    note: "One proof document in the shared library.",
  },
  {
    name: "Link",
    key: "links",
    fields: "id, reqKey, evidenceId, accepted",
    note: "Says that a person accepted an evidence item for a requirement.",
  },
  {
    name: "Section",
    key: "sections",
    fields: "id, bidId, title, text, assigneeId, status",
    note: "One of the five proposal sections.",
  },
  {
    name: "Comment",
    key: "comments",
    fields: "id, sectionId, authorId, text, resolved, at",
    note: "A review note on a section.",
  },
  {
    name: "Member",
    key: "members",
    fields: "id, name, role",
    note: "A fictional person with the Writer or Admin role.",
  },
  {
    name: "AgentRun",
    key: "runs",
    fields: "id, bidId, at, mode, steps",
    note: "One recorded run of the agents. The last 10 are kept.",
  },
  {
    name: "AuditEvent",
    key: "audit",
    fields: "id, at, actor, role, type, detail, bidId",
    note: "One logged action. The last 500 are kept.",
  },
];
const RELATIONS = [
  ["Bid", "has many", "Requirement", "Requirement.bidId = Bid.id"],
  ["Requirement", "has many", "Link", "Link.reqKey = Requirement.key"],
  ["Link", "points to one", "Evidence", "Link.evidenceId = Evidence.id"],
  ["Bid", "has five", "Section", "Section.bidId = Bid.id"],
  ["Section", "has many", "Comment", "Comment.sectionId = Section.id"],
  ["Member", "owns", "Requirement, Section, Comment", "ownerId, assigneeId, authorId = Member.id"],
  ["Bid", "has many", "AgentRun, AuditEvent", "bidId = Bid.id"],
];

function Data() {
  const { state, apply } = useDemo();
  const hydrated = useHydrated();
  const exportJson = () => {
    const { backup: _b, ...rest } = state;
    downloadText("bidready-demo-data.json", JSON.stringify(rest, null, 2), "application/json");
    toast.success("JSON export downloaded.");
  };
  return (
    <Page
      label="Data"
      title="What is stored, and where"
      lede="BidReady keeps one private copy of the demo data in your browser. This page lists every record type, lets you export it and lets you delete it."
    >
      <Block label="Storage" title="Retention">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            Saved in this browser's local storage under one key, schema version {VERSION}.{" "}
            {hydrated && !storageWorks()
              ? "Storage is blocked right now, so data is held in memory and is lost on refresh."
              : "It survives a refresh and stays until you delete it or clear site data."}
          </li>
          <li>
            Nothing is stored on a server. There is no account, so the data cannot follow you to
            another device.
          </li>
          <li>
            Seed dates are stored as day offsets from your first visit, so the sample deadlines stay
            realistic.
          </li>
          <li>
            If the saved copy is missing, damaged or from an older version, the seed is restored
            automatically.
          </li>
          <li>
            All records are synthetic. Meghna Digital Ltd, its members and the buyers are fictional.
          </li>
        </ul>
      </Block>
      <Block label="Dictionary" title="Records and live counts">
        <ul className="border-t-4 border-foreground">
          {DICT.map((d) => (
            <li
              key={d.name}
              className="grid gap-1 border-b border-border py-3 md:grid-cols-[130px_64px_minmax(0,1fr)] md:gap-6"
            >
              <span className="font-extrabold">{d.name}</span>
              <span
                className="id-mono"
                aria-label={`${(state[d.key] as unknown[]).length} records`}
              >
                {(state[d.key] as unknown[]).length}
              </span>
              <span>
                {d.note}
                <span className="id-mono mt-1 block break-words text-muted-foreground">
                  {d.fields}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </Block>
      <Block label="Relations" title="Joined by IDs">
        <ul>
          {RELATIONS.map(([a, verb, b, how]) => (
            <li
              key={`${a}${b}`}
              className="grid gap-1 border-b border-border py-2 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-6"
            >
              <span>
                <span className="font-medium">{a}</span> {verb}{" "}
                <span className="font-medium">{b}</span>
              </span>
              <span className="id-mono break-words text-muted-foreground">{how}</span>
            </li>
          ))}
        </ul>
      </Block>
      <Block label="Your controls" title="Export, delete, restore">
        <div className="grid gap-6">
          <div>
            <button type="button" className={btn("line")} onClick={exportJson}>
              <Download className="size-4" aria-hidden />
              Export as JSON
            </button>
            <p className="mt-1 text-sm text-muted-foreground">
              Downloads every record above in one file.
            </p>
          </div>
          <div>
            {state.backup ? (
              <button
                type="button"
                className={btn("primary")}
                onClick={() => apply(restoreData) && toast.success("Deleted records restored.")}
              >
                Restore deleted data
              </button>
            ) : (
              <button
                type="button"
                className={btn("ink")}
                onClick={() =>
                  apply(deleteData) &&
                  toast.success("All records deleted. You can restore them here.")
                }
              >
                Delete my data
              </button>
            )}
            <p className="mt-1 text-sm text-muted-foreground" role="status">
              {state.backup
                ? "Your records are deleted. A restore copy is kept in this browser until you restore or reset."
                : "Removes all bids, evidence, drafts, runs and log entries. You can restore them afterwards."}
            </p>
          </div>
          <div>
            <button
              type="button"
              className={btn("line")}
              onClick={() => {
                resetSaved();
                toast.success("Demo data restored to the seed.");
              }}
            >
              Reset demo data
            </button>
            <p className="mt-1 text-sm text-muted-foreground">
              Puts back the three sample bids and removes the restore copy.
            </p>
          </div>
        </div>
      </Block>
    </Page>
  );
}
