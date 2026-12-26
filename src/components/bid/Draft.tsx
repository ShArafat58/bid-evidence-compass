import { Link } from "@tanstack/react-router";
import { CircleAlert, MessageSquare } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { btn, Choose, Empty, Id, linkCls, StatusMark } from "@/components/site/kit";
import { addComment, resolveComment, setSectionMeta, setSectionText } from "@/lib/actions";
import {
  checkClaims,
  evidenceState,
  expiryLabel,
  todayOf,
  viewBid,
  type BidView,
  type Claim,
} from "@/lib/rules";
import { useDemo } from "@/lib/store";
import { SECTION_STATUSES, type Section } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Proof Click: the evidence behind a citation, the requirement it supports and the source sentence. */
function ProofClick({ id, v, onClose }: { id: string | null; v: BidView; onClose: () => void }) {
  const { state } = useDemo();
  const e = state.evidence.find((x) => x.id === id);
  const today = todayOf(state);
  const supports = v.reqs.filter((r) => r.evidence.some((x) => x.item.id === id));
  return (
    <Sheet open={!!id} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto border-l-4 border-foreground bg-card sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="text-xl">
            Proof Click <Id>{id}</Id>
          </SheetTitle>
          <SheetDescription className="text-base text-muted-foreground">
            {e
              ? `${e.title} · ${e.type}`
              : "This citation points to evidence that is not in the library."}
          </SheetDescription>
        </SheetHeader>
        {!e ? (
          <p className="mt-4 flex items-start gap-2 border border-gap p-3 font-medium text-gap">
            <CircleAlert className="mt-1 size-4 shrink-0" aria-hidden />
            Evidence needed. Add the document to the library, or remove the citation.
          </p>
        ) : (
          <div className="mt-4 grid gap-5">
            <div>
              <p className="label-serif">Evidence excerpt</p>
              <p className="mt-1">
                <mark>{e.excerpt}</mark>
              </p>
              <p
                className={cn(
                  "mt-2 text-sm",
                  evidenceState(e, today) === "Valid"
                    ? "text-muted-foreground"
                    : "font-medium text-partial",
                )}
              >
                {evidenceState(e, today)} · {expiryLabel(e, today)}
              </p>
            </div>
            <div>
              <p className="label-serif">Requirement it supports</p>
              {supports.length === 0 ? (
                <p className="mt-1 text-sm">
                  Cited in the draft, but not linked to a requirement in this bid.
                </p>
              ) : (
                <ul className="mt-1 grid gap-3">
                  {supports.map((r) => (
                    <li key={r.key} className="border-t border-border pt-2">
                      <p className="flex flex-wrap items-center gap-2 text-sm">
                        <Id>{r.id}</Id> {r.level} <StatusMark status={r.status} />
                      </p>
                      <p className="mt-1">{r.text}</p>
                      <p className="label-serif mt-2 text-base">Original source sentence</p>
                      <blockquote className="border-l-4 border-coral pl-3 text-sm">
                        {r.source || "Added by hand. No source sentence."}
                      </blockquote>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

function Sentence({
  c,
  section,
  onCite,
}: {
  c: Claim;
  section: Section;
  onCite: (id: string) => void;
}) {
  const { state, apply } = useDemo();
  const [adding, setAdding] = useState(false);
  const known = state.evidence.map((e) => e.id);
  const parts = c.text.split(/(\[EV-\d+\])/g);
  const body = parts.map((p, i) => {
    const m = /^\[(EV-\d+)\]$/.exec(p);
    if (!m) return <span key={i}>{p}</span>;
    const id = m[1] ?? "";
    const ok = known.includes(id);
    return (
      <button
        key={i}
        type="button"
        onClick={() => onCite(id)}
        className={cn(
          "id-mono cursor-pointer underline decoration-2 underline-offset-2",
          ok ? "decoration-coral hover:bg-highlight" : "text-gap decoration-gap",
        )}
        aria-label={ok ? `Open proof ${id}` : `${id}: evidence needed`}
      >
        {p}
        {!ok && " Evidence needed"}
      </button>
    );
  });
  if (!c.unsupported) return <>{body} </>;
  const remove = () =>
    apply((s) =>
      setSectionText(
        s,
        section.id,
        (section.text.slice(0, c.start) + section.text.slice(c.end)).replace(/\s{2,}/g, " ").trim(),
        `Unsupported sentence removed from ${section.title}`,
      ),
    ) && toast.success("Sentence removed.");
  const cite = (id: string) => {
    const t = c.text.replace(/([.!?]*)$/, ` [${id}]$1`);
    if (
      apply((s) =>
        setSectionText(
          s,
          section.id,
          section.text.slice(0, c.start) + t + section.text.slice(c.end),
          `Citation ${id} added in ${section.title}`,
        ),
      )
    )
      toast.success(`Citation ${id} added.`);
  };
  return (
    <span
      className="my-2 block border-l-4 border-gap bg-highlight px-3 py-2"
      data-testid="unsupported"
    >
      <span>{body}</span>
      <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <span className="inline-flex items-center gap-1 font-medium text-gap">
          <CircleAlert className="size-4" aria-hidden />
          Unsupported claim
        </span>
        <button
          type="button"
          className={btn("line", true)}
          onClick={() => setAdding(!adding)}
          aria-expanded={adding}
        >
          Add citation
        </button>
        <button type="button" className={btn("line", true)} onClick={remove}>
          Remove sentence
        </button>
      </span>
      {adding && (
        <span className="mt-2 block max-w-sm">
          <Choose
            label="Evidence to cite"
            value=""
            onChange={(id) => id && cite(id)}
            options={state.evidence.map((e) => ({ value: e.id, label: `${e.id} ${e.title}` }))}
          />
        </span>
      )}
    </span>
  );
}

function SectionBlock({
  section,
  onCite,
  readOnly,
}: {
  section: Section;
  onCite: (id: string) => void;
  readOnly: boolean;
}) {
  const { state, apply } = useDemo();
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);
  const [note, setNote] = useState("");
  const claims = checkClaims(
    section.text,
    state.evidence.map((e) => e.id),
  );
  const comments = state.comments.filter((c) => c.sectionId === section.id);
  const members = state.members.map((m) => ({ value: m.id, label: m.name }));
  return (
    <section
      className="grid gap-4 border-t-4 border-foreground pt-4 md:grid-cols-[200px_minmax(0,1fr)] md:gap-8"
      aria-label={section.title}
    >
      <div className="grid content-start gap-3">
        <h3 className="text-xl">{section.title}</h3>
        <Choose
          label="Assignee"
          value={section.assigneeId}
          onChange={(assigneeId) => apply((s) => setSectionMeta(s, section.id, { assigneeId }))}
          options={members}
        />
        <Choose
          label="Status"
          value={section.status}
          onChange={(status) => apply((s) => setSectionMeta(s, section.id, { status }))}
          options={SECTION_STATUSES}
        />
      </div>
      <div className="min-w-0">
        {section.text.trim() ? (
          <p className="text-lg">
            {claims.map((c) => (
              <Sentence key={`${c.start}-${c.text}`} c={c} section={section} onCite={onCite} />
            ))}
          </p>
        ) : (
          <p className="text-muted-foreground">
            No text yet. Write here, or run the agents and press "Use this draft".
          </p>
        )}
        {!readOnly && (
          <div className="mt-3">
            <button
              type="button"
              className={btn("quiet", true)}
              aria-expanded={editing}
              onClick={() => setEditing(!editing)}
            >
              {editing ? "Close editor" : "Edit text"}
            </button>
            {editing && (
              <label className="mt-2 block text-sm font-medium">
                {section.title} text
                <textarea
                  className="mt-1 min-h-40 w-full rounded-sm border border-input bg-card p-3 text-base font-normal"
                  value={section.text}
                  onChange={(e) => {
                    apply((s) => setSectionText(s, section.id, e.target.value, null));
                    setSaved(true);
                  }}
                  onBlur={() =>
                    saved &&
                    apply((s) =>
                      setSectionText(
                        s,
                        section.id,
                        section.text,
                        `Draft section "${section.title}" edited`,
                      ),
                    )
                  }
                />
                <span className="font-normal text-muted-foreground" role="status">
                  {saved
                    ? "Saved automatically."
                    : "Changes save as you type. End factual sentences with a citation such as [EV-05]."}
                </span>
              </label>
            )}
          </div>
        )}
        <div className="mt-4 border-t border-border pt-3">
          <p className="flex items-center gap-2 text-sm font-medium">
            <MessageSquare className="size-4" aria-hidden />
            Comments ({comments.filter((c) => !c.resolved).length} open)
          </p>
          <ul className="mt-2 grid gap-2">
            {comments.map((c) => (
              <li
                key={c.id}
                className={cn(
                  "flex flex-wrap items-start justify-between gap-2 text-sm",
                  c.resolved && "text-muted-foreground",
                )}
              >
                <span className="min-w-0">
                  <span className="font-medium">
                    {state.members.find((m) => m.id === c.authorId)?.name ?? "Member"}:{" "}
                  </span>
                  <span className={cn(c.resolved && "line-through")}>{c.text}</span>
                </span>
                <button
                  type="button"
                  className={btn("line", true)}
                  onClick={() => apply((s) => resolveComment(s, c.id))}
                >
                  {c.resolved ? "Reopen" : "Resolve"}
                </button>
              </li>
            ))}
          </ul>
          <form
            className="mt-2 flex flex-wrap gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (apply((s) => addComment(s, section.id, note))) setNote("");
            }}
          >
            <label className="min-w-0 flex-1">
              <span className="sr-only">Comment on {section.title}</span>
              <input
                className="min-h-9 w-full rounded-sm border border-input bg-card px-3 text-base"
                placeholder="Add a comment"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
            <button type="submit" className={btn("line", true)} disabled={!note.trim()}>
              Comment
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}

export function Draft({ bidId }: { bidId: string }) {
  const { state } = useDemo();
  const v = viewBid(state, bidId);
  const [cite, setCite] = useState<string | null>(null);
  if (!v) return <Empty title="Bid not found" />;
  const open = v.reqs.filter((r) => r.level === "Mandatory" && r.status !== "Covered");
  const readOnly = ["Submitted", "Won", "Lost"].includes(v.bid.stage);
  return (
    <div className="grid gap-8">
      <div className="grid gap-4 border border-foreground bg-card p-4 md:grid-cols-2">
        <div>
          <p className="label-serif">Claim checker</p>
          <p
            className={cn("text-xl font-extrabold", v.unsupported ? "text-gap" : "text-covered")}
            aria-live="polite"
          >
            {v.unsupported} unsupported claim{v.unsupported === 1 ? "" : "s"}
          </p>
          <p className="text-sm text-muted-foreground">
            A sentence is flagged when it has no evidence citation and contains a digit, a
            percentage, or the words certified, guarantee, proven or will.
          </p>
        </div>
        <div>
          <p className="label-serif">Evidence needed</p>
          {open.length === 0 ? (
            <p className="text-sm">Every mandatory requirement has valid proof.</p>
          ) : (
            <ul className="grid gap-1 text-sm">
              {open.map((r) => (
                <li key={r.key} className="flex flex-wrap items-center gap-2">
                  <Id>{r.id}</Id> <StatusMark status={r.status} />{" "}
                  <span className="min-w-0">{r.text}</span>
                </li>
              ))}
            </ul>
          )}
          {open.length > 0 && (
            <Link
              to="/app/bids/$id"
              params={{ id: bidId }}
              search={{ tab: "matrix" }}
              className={cn(linkCls, "mt-2 inline-block text-sm")}
            >
              Fix in the matrix
            </Link>
          )}
        </div>
      </div>
      {v.sections.map((s) => (
        <SectionBlock key={s.id} section={s} onCite={setCite} readOnly={readOnly} />
      ))}
      <ProofClick id={cite} v={v} onClose={() => setCite(null)} />
    </div>
  );
}
