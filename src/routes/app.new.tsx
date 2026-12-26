import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Plus, Trash2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { AppNav } from "@/components/bid/Bits";
import { btn, Choose, Empty, fieldCls, Id, Page } from "@/components/site/kit";
import { createBid } from "@/lib/actions";
import {
  categorize,
  extract,
  money,
  SAMPLE_RFP,
  splitSentences,
  type Extracted,
  type Extraction,
} from "@/lib/rules";
import { seo } from "@/lib/seo";
import { useDemo } from "@/lib/store";
import { CATEGORIES } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/new")({
  head: () =>
    seo(
      "New bid",
      "Paste an RFP, grant or tender. A rule engine extracts the requirements and shows the source sentence for each.",
    ),
  component: NewBid,
});

const buyerOf = (text: string) =>
  /(?:^|\. )(?:The )?([A-Z][A-Za-z&' -]{2,60}?) (?:invites|requests|seeks|publishes)\b/.exec(
    text,
  )?.[1] ?? "";

function NewBid() {
  const { apply } = useDemo();
  const nav = useNavigate();
  const [text, setText] = useState("");
  const [meta, setMeta] = useState<Extraction | null>(null);
  const [reqs, setReqs] = useState<Extracted[]>([]);
  const [title, setTitle] = useState("");
  const [buyer, setBuyer] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const source = useRef<HTMLDivElement>(null);

  const load = (t: string) => {
    setText(t);
    const x = extract(t);
    setMeta(t.trim() ? x : null);
    setReqs(x.requirements);
    setPicked(null);
    setTitle((splitSentences(t)[0]?.text ?? "").replace(/[.!?]+$/, "").slice(0, 80));
    setBuyer(buyerOf(t));
  };
  const onFile = async (f: File | undefined) => {
    if (!f) return;
    if (!/\.(txt|md)$/i.test(f.name))
      return void toast.error("Only .txt and .md files can be read. PDF import is planned.");
    if (f.size > 500_000)
      return void toast.error("That file is over 500 KB. Paste the relevant part instead.");
    load(await f.text());
    toast.success(`${f.name} loaded.`);
  };
  const patch = (id: string, p: Partial<Extracted>) =>
    setReqs((rs) => rs.map((r) => (r.id === id ? { ...r, ...p } : r)));
  const add = () => {
    const id = `N${Date.now()}`;
    setReqs((rs) => [
      ...rs,
      { id, text: "", level: "Mandatory", category: "Technical", source: "" },
    ]);
  };
  const create = () => {
    const clean = reqs.filter((r) => r.text.trim());
    if (clean.length === 0) return void toast.error("Add at least one requirement first.");
    let id = "";
    const ok = apply((s) => {
      const r = createBid(s, {
        title,
        buyer,
        text,
        requirements: clean.map((r) => ({ ...r, category: r.category ?? categorize(r.text) })),
        budget: meta?.budget ?? null,
        days: meta?.days ?? null,
      });
      id = r.id;
      return r.state;
    });
    if (ok) {
      toast.success(`${id} created with ${clean.length} requirements.`);
      void nav({ to: "/app/bids/$id", params: { id }, search: { tab: "matrix" } });
    }
  };
  const pickedSource = reqs.find((r) => r.id === picked)?.source ?? "";
  const mand = reqs.filter((r) => r.level === "Mandatory").length;

  return (
    <Page
      wide
      label="New bid"
      title="Read the document"
      lede="Paste the RFP, grant call or tender. The rule engine splits it into sentences and keeps the ones that state a requirement."
    >
      <AppNav />
      <section className="mt-6 grid gap-3">
        <label htmlFor="rfp" className="font-medium">
          Document text
        </label>
        <textarea
          id="rfp"
          className={cn(fieldCls, "min-h-40")}
          value={text}
          onChange={(e) => load(e.target.value)}
          placeholder="Paste the text of the RFP, grant call or tender here"
        />
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className={btn("primary")} onClick={() => load(SAMPLE_RFP)}>
            Load sample RFP
          </button>
          <button type="button" className={btn("line")} onClick={() => file.current?.click()}>
            <Upload className="size-4" aria-hidden />
            Choose a .txt or .md file
          </button>
          <input
            ref={file}
            type="file"
            accept=".txt,.md,text/plain,text/markdown"
            className="sr-only"
            aria-label="Choose a .txt or .md file"
            tabIndex={-1}
            onChange={(e) => void onFile(e.target.files?.[0]).then(() => (e.target.value = ""))}
          />
          {text && (
            <button type="button" className={btn("quiet")} onClick={() => load("")}>
              Clear
            </button>
          )}
        </div>
        <p className="text-sm text-muted-foreground">
          PDF import is planned. For now, copy the text out of the PDF and paste it here. The text
          stays in your browser.
        </p>
      </section>

      {!meta ? (
        <div className="mt-8">
          <Empty title="Nothing to extract yet">
            Paste a document or press "Load sample RFP" to see the split view.
          </Empty>
        </div>
      ) : (
        <>
          <p className="rule-thick mt-10 pt-3 text-lg" role="status" data-testid="extract-summary">
            <span className="font-extrabold">{reqs.length} requirements</span>: {mand} mandatory and{" "}
            {reqs.length - mand} optional, from {meta.sentences} sentences.{" "}
            <span className="text-muted-foreground">
              Budget: {meta.budget ? money(meta.budget.amount, meta.budget.currency) : "not found"}.
              Deadline: {meta.days != null ? `in ${meta.days} days` : "not found"}.
            </span>
          </p>
          <div className="mt-6 grid gap-8 lg:grid-cols-2">
            <div ref={source}>
              <p className="label-serif">Source text</p>
              <p className="mt-2 text-lg" data-testid="source">
                {splitSentences(text).map((s) =>
                  picked && s.text === pickedSource ? (
                    <mark
                      key={s.start}
                      data-testid="highlight"
                      className="outline-2 outline-foreground"
                    >
                      {s.text}{" "}
                    </mark>
                  ) : (
                    <span key={s.start}>{s.text} </span>
                  ),
                )}
              </p>
              <p className="mt-3 text-sm text-muted-foreground">
                {picked
                  ? pickedSource
                    ? "The highlighted sentence is the exact source of the selected requirement."
                    : "This requirement was added by hand, so it has no source sentence."
                  : "Click a requirement to highlight its source sentence."}
              </p>
            </div>
            <div>
              <p className="label-serif">Extracted requirements</p>
              {reqs.length === 0 && (
                <p className="mt-2">
                  No sentence contains must, shall, required, mandatory, should, may, preferred or
                  desirable. Add requirements by hand.
                </p>
              )}
              <ol className="mt-2">
                {reqs.map((r, i) => (
                  <li
                    key={r.id}
                    className={cn(
                      "grid gap-2 border-t border-border py-3",
                      picked === r.id && "bg-card",
                    )}
                  >
                    <button
                      type="button"
                      aria-pressed={picked === r.id}
                      className="cursor-pointer text-left hover:text-primary"
                      onClick={() => {
                        setPicked(r.id);
                        source.current?.scrollIntoView({ block: "nearest" });
                      }}
                    >
                      <Id>R{i + 1}</Id>{" "}
                      <span className="text-sm text-muted-foreground">Show source sentence</span>
                    </button>
                    <label>
                      <span className="sr-only">Text of requirement R{i + 1}</span>
                      <textarea
                        className={cn(fieldCls, "min-h-16")}
                        value={r.text}
                        onChange={(e) => patch(r.id, { text: e.target.value })}
                        onFocus={() => setPicked(r.id)}
                      />
                    </label>
                    <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-end gap-2">
                      <Choose
                        label={`Level of R${i + 1}`}
                        hideLabel
                        value={r.level}
                        onChange={(level) => patch(r.id, { level })}
                        options={["Mandatory", "Optional"] as const}
                      />
                      <Choose
                        label={`Category of R${i + 1}`}
                        hideLabel
                        value={r.category}
                        onChange={(category) => patch(r.id, { category })}
                        options={CATEGORIES}
                      />
                      <button
                        type="button"
                        className={btn("line", true)}
                        aria-label={`Delete R${i + 1}`}
                        onClick={() => setReqs((rs) => rs.filter((x) => x.id !== r.id))}
                      >
                        <Trash2 className="size-4" aria-hidden />
                      </button>
                    </div>
                  </li>
                ))}
              </ol>
              <button type="button" className={cn(btn("line"), "mt-3")} onClick={add}>
                <Plus className="size-4" aria-hidden />
                Add requirement
              </button>
            </div>
          </div>
          <section className="rule-thick mt-10 grid gap-4 pt-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] md:items-end">
            <label className="text-sm font-medium">
              Bid title
              <input
                className={cn(fieldCls, "mt-1 font-normal")}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </label>
            <label className="text-sm font-medium">
              Buyer
              <input
                className={cn(fieldCls, "mt-1 font-normal")}
                value={buyer}
                onChange={(e) => setBuyer(e.target.value)}
              />
            </label>
            <button type="button" className={btn("primary")} onClick={create}>
              Create bid
            </button>
          </section>
        </>
      )}
    </Page>
  );
}
