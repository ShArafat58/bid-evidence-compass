import { createFileRoute } from "@tanstack/react-router";
import { Download } from "lucide-react";
import { useState } from "react";
import { btn, Choose, Empty, fieldCls, Id, Page } from "@/components/site/kit";
import { downloadText } from "@/lib/package";
import { seo } from "@/lib/seo";
import { useDemo, useHydrated } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/audit")({
  head: () =>
    seo(
      "Audit log",
      "A searchable log of real actions in this demo, with CSV export. Stored in this browser and not tamper-proof.",
    ),
  component: Audit,
});

const csv = (v: string) => `"${v.replace(/"/g, '""')}"`;

function Audit() {
  const { state } = useDemo();
  const hydrated = useHydrated();
  const [q, setQ] = useState("");
  const [type, setType] = useState("All actions");
  const types = ["All actions", ...new Set(state.audit.map((a) => a.type))];
  const rows = [...state.audit]
    .reverse()
    .filter(
      (a) =>
        (type === "All actions" || a.type === type) &&
        `${a.actor} ${a.type} ${a.detail} ${a.bidId ?? ""}`
          .toLowerCase()
          .includes(q.trim().toLowerCase()),
    );
  const exportCsv = () =>
    downloadText(
      "bidready-audit-log.csv",
      [
        "id,time,actor,role,type,bid,detail",
        ...rows.map((a) =>
          [a.id, new Date(a.at).toISOString(), a.actor, a.role, a.type, a.bidId ?? "", a.detail]
            .map(csv)
            .join(","),
        ),
      ].join("\n"),
      "text/csv",
    );
  return (
    <Page
      label="Audit log"
      title="What was done, when and by whom"
      lede="Every extraction, evidence, link, draft, attack, approval, stage, download, role and reset action is written here with its time and actor."
    >
      <p className="mt-6 border border-foreground bg-highlight p-3 font-medium" role="note">
        This log is stored in this browser and is not tamper-proof. Clearing site data or pressing
        "Reset demo data" removes it. Actors are demo roles, not verified people.
      </p>
      <div className="mt-6 grid gap-3 md:grid-cols-[minmax(0,1fr)_200px_auto] md:items-end">
        <label className="text-sm font-medium">
          Search the log
          <input
            type="search"
            className={cn(fieldCls, "mt-1 font-normal")}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Actor, action, bid or words"
          />
        </label>
        <Choose label="Action type" value={type} onChange={setType} options={types} />
        <button
          type="button"
          className={btn("line")}
          onClick={exportCsv}
          disabled={rows.length === 0}
        >
          <Download className="size-4" aria-hidden />
          Export CSV
        </button>
      </div>
      <p className="mt-4 text-sm text-muted-foreground" role="status">
        Showing {rows.length} of {state.audit.length} events, newest first.
      </p>
      {rows.length === 0 ? (
        <div className="mt-4">
          <Empty title={state.audit.length ? "No event matches" : "No events yet"}>
            {state.audit.length
              ? "Try other words or another action type."
              : "Do something in the workspace and it appears here."}
          </Empty>
        </div>
      ) : (
        <ol className="mt-3 border-t-4 border-foreground">
          {rows.map((a) => (
            <li
              key={a.id}
              className="grid gap-x-6 gap-y-1 border-b border-border py-3 text-sm md:grid-cols-[170px_150px_90px_minmax(0,1fr)]"
            >
              <span className="text-muted-foreground">
                {hydrated ? new Date(a.at).toLocaleString() : "…"}
              </span>
              <span>
                {a.actor} <span className="text-muted-foreground">· {a.role}</span>
              </span>
              <span className="font-medium">{a.type}</span>
              <span className="min-w-0 break-words">
                {a.bidId && <Id>{a.bidId} </Id>}
                {a.detail}
              </span>
            </li>
          ))}
        </ol>
      )}
    </Page>
  );
}
