import { Link } from "@tanstack/react-router";
import { CircleCheck, CircleX, Download, Lock, LockOpen } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { btn, Empty, linkCls, ProofLine } from "@/components/site/kit";
import { logDownload, moveStage } from "@/lib/actions";
import { buildPackage, downloadText } from "@/lib/package";
import { viewBid } from "@/lib/rules";
import { useDemo } from "@/lib/store";
import { cn } from "@/lib/utils";

export function Approval({ bidId }: { bidId: string }) {
  const { state, apply } = useDemo();
  const v = viewBid(state, bidId);
  const [comment, setComment] = useState("");
  const [refused, setRefused] = useState("");
  if (!v) return <Empty title="Bid not found" />;
  const { bid, gate } = v;
  const done = ["Submitted", "Won", "Lost"].includes(bid.stage);
  const conditions = [
    {
      ok: gate.mandatoryCovered,
      title: "Every mandatory requirement is Covered",
      detail: gate.mandatoryCovered
        ? "All mandatory requirements have valid, accepted evidence."
        : `Not Covered: ${gate.openMandatory.join(", ")}.`,
      tab: "matrix",
      fix: "Fix in the matrix",
    },
    {
      ok: gate.noUnsupported,
      title: "Unsupported claims equal zero",
      detail: gate.noUnsupported
        ? "Every factual sentence has a citation."
        : `${v.unsupported} sentence${v.unsupported === 1 ? "" : "s"} without proof in the draft.`,
      tab: "draft",
      fix: "Fix in the draft",
    },
    {
      ok: gate.approved,
      title: "An Admin has approved",
      detail: gate.approved
        ? `Approved by ${bid.approval.by ?? "an Admin"}.`
        : bid.approval.state === "requested"
          ? `Requested by ${bid.approval.by ?? "a Writer"}. Waiting for an Admin.`
          : "Not requested yet.",
      tab: "approval",
      fix: "Request below",
    },
  ];
  const act = (to: Parameters<typeof moveStage>[2], ok: string, note: string | null = null) => {
    setRefused("");
    let why = "";
    const done = apply((s) => {
      try {
        return moveStage(s, bidId, to, note);
      } catch (e) {
        why = e instanceof Error ? e.message : "";
        throw e;
      }
    });
    if (done) {
      toast.success(ok);
      setComment("");
    } else setRefused(why);
  };
  const download = () => {
    const p = buildPackage(state, v);
    downloadText(p.name, p.html, "text/html");
    apply((s) => logDownload(s, bidId, p.label));
    toast.success(`${p.label} downloaded. The download is in the audit log.`);
  };
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0">
        <div className="flex items-center gap-3 border-t-4 border-foreground pt-4">
          {gate.open ? (
            <LockOpen className="size-6 text-covered" aria-hidden />
          ) : (
            <Lock className="size-6 text-gap" aria-hidden />
          )}
          <h3 className="text-xl">
            {done
              ? `Submission recorded. Stage: ${bid.stage}.`
              : gate.open
                ? "Submission gate is open"
                : "Submission gate is locked"}
          </h3>
        </div>
        <ProofLine
          status={
            gate.open ? "Covered" : gate.mandatoryCovered && gate.noUnsupported ? "Partial" : "Gap"
          }
          labels
          className="mt-4 max-w-md"
        />
        <ol className="mt-6">
          {conditions.map((c, i) => (
            <li
              key={c.title}
              className="grid gap-1 border-t border-border py-3 sm:grid-cols-[32px_minmax(0,1fr)_auto] sm:items-start sm:gap-4"
            >
              <span className="id-mono">{i + 1}</span>
              <div>
                <p className="font-medium">{c.title}</p>
                <p className="text-sm text-muted-foreground">{c.detail}</p>
                {!c.ok && c.tab !== "approval" && (
                  <Link
                    to="/app/bids/$id"
                    params={{ id: bidId }}
                    search={{ tab: c.tab }}
                    className={cn(linkCls, "text-sm")}
                  >
                    {c.fix}
                  </Link>
                )}
              </div>
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 text-sm font-medium",
                  c.ok ? "text-covered" : "text-gap",
                )}
              >
                {c.ok ? (
                  <CircleCheck className="size-4" aria-hidden />
                ) : (
                  <CircleX className="size-4" aria-hidden />
                )}
                {c.ok ? "Met" : "Not met"}
              </span>
            </li>
          ))}
        </ol>
        {bid.approvalNote && (
          <p role="status" className="mt-4 border border-foreground bg-highlight p-3 font-medium">
            {bid.approvalNote}
          </p>
        )}
        {bid.approval.state === "returned" && (
          <p role="status" className="mt-4 border border-foreground bg-card p-3">
            <span className="font-medium">Returned by {bid.approval.by}:</span>{" "}
            {bid.approval.comment}
          </p>
        )}
      </div>
      <aside className="grid content-start gap-4">
        <div className="border-t-4 border-foreground pt-3">
          <p className="label-serif">You are acting as</p>
          <p className="text-xl font-extrabold">{state.role}</p>
          <p className="text-sm text-muted-foreground">
            A Writer can request approval. Only an Admin can approve or return. Switch role in the
            header.
          </p>
        </div>
        {!done && (
          <>
            <button
              type="button"
              className={btn("line")}
              disabled={bid.stage !== "Draft"}
              onClick={() => act("In review", "Approval requested.")}
            >
              Request approval
            </button>
            <button
              type="button"
              className={btn("primary")}
              disabled={gate.approved}
              onClick={() => act("Approved", "Bid approved. The gate is open.")}
            >
              Approve
            </button>
            <label className="block text-sm font-medium">
              Comment for the writer
              <textarea
                className="mt-1 min-h-20 w-full rounded-sm border border-input bg-card p-2 text-base font-normal"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
            </label>
            <button
              type="button"
              className={btn("line")}
              disabled={bid.stage !== "In review"}
              onClick={() =>
                state.role === "Admin"
                  ? act("Draft", "Returned to the writer.", comment)
                  : setRefused("Only an Admin can return a bid.")
              }
            >
              Return with comment
            </button>
            {refused && (
              <p
                role="alert"
                className="flex items-start gap-2 border border-gap bg-card p-3 text-sm font-medium text-gap"
              >
                <CircleX className="mt-0.5 size-4 shrink-0" aria-hidden />
                Refused: {refused}
              </p>
            )}
          </>
        )}
        <div className="grid gap-2 border-t border-border pt-4">
          <button
            type="button"
            className={btn("ink")}
            disabled={!gate.open || done}
            onClick={() => act("Submitted", "Simulated submission recorded. Nothing was sent.")}
          >
            Submit
            <span className="label-serif text-base text-background">Simulated submission</span>
          </button>
          <p className="text-sm text-muted-foreground">
            {done
              ? "This bid has been submitted in the simulation."
              : gate.open
                ? "Nothing is sent to the buyer. The stage changes to Submitted."
                : "Locked until all three conditions are met."}
          </p>
          <button type="button" className={btn("line")} onClick={download}>
            <Download className="size-4" aria-hidden />
            Download package
            {!gate.approved && <span className="label-serif text-base">Draft package</span>}
          </button>
          <p className="text-sm text-muted-foreground">
            A formatted HTML file with the proposal, compliance matrix and evidence index from
            current data.
          </p>
        </div>
      </aside>
    </div>
  );
}
