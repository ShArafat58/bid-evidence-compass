import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { btn, fieldCls, Choose } from "@/components/site/kit";
import { addEvidence, type NewEvidence } from "@/lib/actions";
import { DAY } from "@/lib/rules";
import { sampleEvidence } from "@/lib/samples";
import { useDemo } from "@/lib/store";
import { EVIDENCE_TYPES, type Requirement } from "@/lib/types";

const pad = (n: number) => String(n).padStart(2, "0");
const toDate = (first: number, offset: number) => {
  const d = new Date(first + offset * DAY + DAY / 2);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const toOffset = (first: number, date: string) =>
  Math.floor((new Date(`${date}T12:00:00`).getTime() - first) / DAY);
const BLANK = { title: "", type: "Policy", excerpt: "", date: "", confirmed: false };

/** Add evidence to the library and, when a requirement is given, link it at once. */
export function EvidenceForm({
  open,
  onClose,
  req,
}: {
  open: boolean;
  onClose: () => void;
  req: Pick<Requirement, "id" | "key" | "text"> | null;
}) {
  const { state, apply } = useDemo();
  const [f, setF] = useState(BLANK);
  const [error, setError] = useState("");
  useEffect(() => {
    if (open) {
      setF(BLANK);
      setError("");
    }
  }, [open]);
  const first = state.firstVisit ?? 0;
  const fill = () => {
    const s = sampleEvidence(req);
    setF({
      title: s.title,
      type: s.type,
      excerpt: s.excerpt,
      date: s.expiryOffset == null ? "" : toDate(first, s.expiryOffset),
      confirmed: false,
    });
  };
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.title.trim() || !f.excerpt.trim()) return setError("Add a title and an excerpt.");
    if (!f.confirmed) return setError("Tick the box to confirm this is accurate.");
    const n: NewEvidence = {
      title: f.title,
      type: f.type,
      excerpt: f.excerpt,
      expiryOffset: f.date ? toOffset(first, f.date) : null,
      confirmed: true,
    };
    if (apply((s) => addEvidence(s, n, req?.key ?? null))) {
      toast.success(
        req ? `Evidence saved and linked to ${req.id}.` : "Evidence saved to the library.",
      );
      onClose();
    }
  };
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto rounded-sm border-foreground bg-card sm:rounded-sm">
        <DialogHeader>
          <DialogTitle className="text-xl">
            {req ? `Add evidence for ${req.id}` : "Add evidence"}
          </DialogTitle>
          <DialogDescription className="text-base text-muted-foreground">
            {req
              ? req.text
              : "The item is added to the library. Link it to a requirement from a bid matrix."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={save} className="grid gap-4" noValidate>
          <button type="button" className={btn("line", true)} onClick={fill}>
            Use sample evidence
          </button>
          <label className="block text-sm font-medium">
            Title
            <input
              className={`${fieldCls} mt-1 font-normal`}
              value={f.title}
              onChange={(e) => setF({ ...f, title: e.target.value })}
              required
            />
          </label>
          <Choose
            label="Type"
            value={f.type}
            onChange={(type) => setF({ ...f, type })}
            options={EVIDENCE_TYPES}
          />
          <label className="block text-sm font-medium">
            Excerpt
            <textarea
              className={`${fieldCls} mt-1 min-h-28 font-normal`}
              value={f.excerpt}
              onChange={(e) => setF({ ...f, excerpt: e.target.value })}
              required
            />
          </label>
          <label className="block text-sm font-medium">
            Expiry date{" "}
            <span className="font-normal text-muted-foreground">
              (leave empty if it never expires)
            </span>
            <input
              type="date"
              className={`${fieldCls} mt-1 font-normal`}
              value={f.date}
              onChange={(e) => setF({ ...f, date: e.target.value })}
            />
          </label>
          <label className="flex items-start gap-3 text-base">
            <input
              type="checkbox"
              className="mt-1 size-5 accent-[var(--primary)]"
              checked={f.confirmed}
              onChange={(e) => setF({ ...f, confirmed: e.target.checked })}
            />
            I confirm this is accurate
          </label>
          {error && (
            <p
              role="alert"
              className="border border-gap bg-background px-3 py-2 text-sm font-medium text-gap"
            >
              {error}
            </p>
          )}
          <div className="flex flex-wrap gap-3">
            <button type="submit" className={btn("primary")}>
              {req ? "Save and link evidence" : "Save evidence"}
            </button>
            <button type="button" className={btn("line")} onClick={onClose}>
              Cancel
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
