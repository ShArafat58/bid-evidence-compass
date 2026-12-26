import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, Minus } from "lucide-react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { Block, btn, Empty, Id, Page } from "@/components/site/kit";
import { setAi, setRole } from "@/lib/actions";
import { PERMISSIONS, viewBid } from "@/lib/rules";
import { seo } from "@/lib/seo";
import { resetSaved, useDemo } from "@/lib/store";

export const Route = createFileRoute("/admin")({
  head: () =>
    seo(
      "Admin",
      "Approval queue, roles and permissions, the AI setting, demo reset and live usage counts.",
    ),
  component: Admin,
});

function Admin() {
  const { state, apply } = useDemo();
  const admin = state.role === "Admin";
  const queue = state.bids.filter((b) => b.approval.state === "requested");
  const count = (t: string) => state.audit.filter((a) => a.type === t).length;
  const usage: [string, number][] = [
    ["Bids", state.bids.length],
    ["Requirements", state.requirements.length],
    ["Evidence items", state.evidence.length],
    ["Agent runs", state.runs.length],
    ["Attacks logged", count("attack")],
    ["Downloads", count("download")],
    ["Audit events", state.audit.length],
  ];
  return (
    <Page
      label={`Admin · ${state.role} view`}
      title="Admin"
      lede="Approvals, roles, the AI setting and the demo reset."
    >
      {!admin && (
        <div
          className="mt-8 flex flex-wrap items-center justify-between gap-3 border border-foreground bg-highlight p-4"
          role="status"
        >
          <p className="font-medium">
            Read-only view. You are a Writer, so approvals and settings are locked.
          </p>
          <button
            type="button"
            className={btn("ink")}
            onClick={() => apply((s) => setRole(s, "Admin"))}
          >
            Switch to Admin
          </button>
        </div>
      )}
      <Block label="Approval queue" title={`${queue.length} waiting`}>
        {queue.length === 0 ? (
          <Empty title="Nothing is waiting for approval">
            A Writer requests approval from a bid's Approval tab.
          </Empty>
        ) : (
          <ul>
            {queue.map((b) => {
              const v = viewBid(state, b.id);
              return (
                <li
                  key={b.id}
                  className="grid gap-2 border-b border-border py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
                >
                  <div>
                    <p>
                      <Id>{b.id}</Id> <span className="font-medium">{b.title}</span>
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Requested by {b.approval.by}. Readiness {v?.score}. Unsupported claims:{" "}
                      {v?.unsupported}. Open mandatory proof:{" "}
                      {v?.gate.openMandatory.join(", ") || "none"}.
                    </p>
                  </div>
                  <Link
                    to="/app/bids/$id"
                    params={{ id: b.id }}
                    search={{ tab: "approval" }}
                    className={btn(admin ? "primary" : "line", true)}
                  >
                    {admin ? "Review and approve" : "View"}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Block>
      <Block label="Roles" title="Who can do what">
        <ul className="mb-4 grid gap-1">
          {state.members.map((m) => (
            <li key={m.id}>
              <span className="font-medium">{m.name}</span>{" "}
              <span className="text-muted-foreground">· {m.role}</span>
            </li>
          ))}
        </ul>
        <div className="grid grid-cols-[minmax(0,1fr)_64px_64px] border-t-4 border-foreground text-sm">
          <span className="label-serif py-2 text-base">Action</span>
          <span className="label-serif py-2 text-base">Writer</span>
          <span className="label-serif py-2 text-base">Admin</span>
          {Object.values(PERMISSIONS).map((p) => (
            <div
              key={p.label}
              className="col-span-3 grid grid-cols-subgrid border-t border-border py-2"
            >
              <span>{p.label}</span>
              {[p.Writer, p.Admin].map((ok, i) => (
                <span key={i} className={ok ? "text-covered" : "text-gap"}>
                  {ok ? (
                    <Check className="inline size-4" aria-hidden />
                  ) : (
                    <Minus className="inline size-4" aria-hidden />
                  )}{" "}
                  {ok ? "Yes" : "No"}
                </span>
              ))}
            </div>
          ))}
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          These rules are enforced inside the shared action functions, not only by hiding buttons.
          Demo roles are a simulation, not real authentication.
        </p>
      </Block>
      <Block label="AI setting" title="Rules mode is the default">
        <label className="flex items-center gap-3 font-medium">
          <Switch
            checked={state.ai.enabled}
            disabled={!admin}
            aria-label="Allow the Use AI switch"
            onCheckedChange={(enabled) =>
              apply((s) => setAi(s, { enabled })) &&
              toast.success(
                enabled
                  ? "AI mode can be switched on in the Agents tab."
                  : "AI mode is off. Agents use Rules mode only.",
              )
            }
          />
          Allow the "Use AI" switch in the Agents tab
        </label>
        <p className="mt-2 text-sm text-muted-foreground">
          Currently {state.ai.enabled ? "allowed" : "not allowed"}. Consent to send text:{" "}
          {state.ai.consent ? "given in this browser" : "not given yet"}. Even when allowed, each
          person is asked for consent first, and Rules mode takes over if AI fails or takes over 20
          seconds.
        </p>
        {state.ai.consent && (
          <button
            type="button"
            className={`${btn("line", true)} mt-3`}
            onClick={() =>
              apply((s) => setAi(s, { consent: false })) && toast.success("Consent withdrawn.")
            }
          >
            Withdraw consent
          </button>
        )}
      </Block>
      <Block label="Usage" title="Live counts">
        <dl className="grid grid-cols-2 gap-x-6 sm:grid-cols-4">
          {usage.map(([k, n]) => (
            <div key={k} className="border-t border-border py-3">
              <dd className="text-2xl font-extrabold">{n}</dd>
              <dt className="text-sm text-muted-foreground">{k}</dt>
            </div>
          ))}
        </dl>
        <p className="mt-2 text-sm text-muted-foreground">
          Counted from the records saved in this browser.
        </p>
      </Block>
      <Block label="Reset" title="Start over">
        <p>
          Restores the three sample bids, the evidence library and the seeded draft. Your changes in
          this browser are removed.
        </p>
        <button
          type="button"
          className={`${btn("primary")} mt-3`}
          onClick={() => {
            resetSaved();
            toast.success("Demo data restored.");
          }}
        >
          Reset demo data
        </button>
      </Block>
    </Page>
  );
}
