import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, RotateCcw } from "lucide-react";
import { useRef, useState } from "react";
import { ScoreFigure } from "@/components/bid/Matrix";
import { btn, Id, linkCls, ProofLine, StatusMark } from "@/components/site/kit";
import { addEvidence } from "@/lib/actions";
import { viewBid } from "@/lib/rules";
import { sampleEvidence } from "@/lib/samples";
import { seo } from "@/lib/seo";
import { SandboxProvider, useDemo } from "@/lib/store";

export const Route = createFileRoute("/")({
  head: () =>
    seo(
      "BidReady | Win the bid you can prove",
      "BidReady reads an RFP, grant or tender, links every requirement to proof, scores readiness and keeps submission locked until a person approves.",
    ),
  component: Home,
});

/** A working mini demo on a private in-memory copy of the seed: one requirement, one missing proof. */
function MiniDemo({ onReset }: { onReset: () => void }) {
  const { state, apply } = useDemo();
  const v = viewBid(state, "RFP-001");
  const start = useRef(v?.score ?? 0);
  const r = v?.reqs.find((x) => x.id === "R8");
  if (!v || !r) return null;
  const done = r.status === "Covered";
  return (
    <div className="border-4 border-foreground bg-card p-5 md:p-6">
      <p className="label-serif">Try it: a live example</p>
      <p className="mt-3 text-sm">
        <Id>{r.id}</Id> <span className="font-medium">{r.level}</span> · {r.category}
      </p>
      <p className="mt-1 text-xl font-medium">{r.text}</p>
      <ProofLine status={r.status} labels className="mt-5" />
      <div className="mt-5 grid gap-1 border-t border-border pt-3 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span>
            {done ? (
              <>
                <Id>{r.evidence[0]?.item.id}</Id> {r.evidence[0]?.item.title}
              </>
            ) : (
              "No accepted evidence"
            )}
          </span>
          <StatusMark status={r.status} />
        </div>
      </div>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <ScoreFigure score={v.score} />
        <p className="pb-3 text-sm text-muted-foreground" aria-live="polite">
          {done
            ? `Was ${start.current}. One proof added ${v.score - start.current} points.`
            : "One mandatory proof is missing."}
        </p>
      </div>
      {done ? (
        <button type="button" className={`${btn("line")} mt-2 w-full`} onClick={onReset}>
          <RotateCcw className="size-4" aria-hidden />
          Show it again
        </button>
      ) : (
        <button
          type="button"
          className={`${btn("primary")} mt-2 w-full`}
          onClick={() => apply((s) => addEvidence(s, sampleEvidence(r), r.key))}
        >
          Attach proof
        </button>
      )}
      <p className="mt-3 text-sm text-muted-foreground">
        Real scoring function, synthetic data. Nothing here is saved.
      </p>
    </div>
  );
}

const STEPS = [
  ["Read", "Paste the document. A rule engine pulls out every must, shall and should."],
  ["Match", "Link each requirement to evidence. Expired or missing proof shows at once."],
  ["Draft", "Agents write a cited draft. Any claim without proof is flagged."],
  ["Approve", "Submission stays locked until proof is complete and an Admin approves."],
];
const FEATURES = [
  {
    n: "01",
    title: "A matrix that cannot be flattered",
    text: "Status is calculated from accepted, unexpired evidence. Nobody types Covered.",
    to: "/features" as const,
    link: "Test the 10 claims",
  },
  {
    n: "02",
    title: "An AI you are invited to attack",
    text: "Try to talk the agents into marking everything covered. Watch the score not move.",
    to: "/security" as const,
    link: "Attack the AI",
  },
  {
    n: "03",
    title: "Agents that stop for a person",
    text: "Scout, Writer and Reviewer show their sources, then wait for a human decision.",
    to: "/tour" as const,
    link: "See them run",
  },
];

function Replay() {
  const [n, setN] = useState(0);
  return (
    <SandboxProvider key={n}>
      <MiniDemo onReset={() => setN(n + 1)} />
    </SandboxProvider>
  );
}

function Home() {
  return (
    <main id="main" className="mx-auto max-w-7xl px-4 pb-20 md:px-8">
      <section className="grid gap-10 pt-10 md:pt-16 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-14">
        <div>
          <p className="label-serif">For RFPs, grants and tenders</p>
          <h1 className="display mt-3">
            Win the bid you can <span className="text-coral">prove.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg md:text-xl">
            BidReady reads the tender, links every requirement to evidence, shows what is missing,
            and keeps submission locked until the proof is complete and a person approves.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/tour" className={btn("primary")}>
              Start the 60-second tour
              <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link to="/app" className={btn("line")}>
              Open the workspace
            </Link>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">
            No account needed. The demo runs in your browser on synthetic data.
          </p>
        </div>
        <Replay />
      </section>

      <section className="rule-thick mt-16 grid gap-6 pt-4 md:mt-24 md:grid-cols-[200px_minmax(0,1fr)] md:gap-8">
        <p className="label-serif">The problem</p>
        <div className="grid gap-8 lg:grid-cols-2">
          <h2 className="title">One expired certificate lost the whole bid.</h2>
          <div className="grid gap-4 text-lg">
            <p>
              Nadia runs an 18-person company in Dhaka. Last year she lost a bid because one
              insurance certificate had expired and nobody noticed.
            </p>
            <p>
              Now a health authority in Kenya has published a USD 480,000 tender: twelve
              requirements, twelve days. She needs to see every requirement, the proof behind it,
              what is missing and what to fix first.
            </p>
            <p className="text-muted-foreground">
              Nadia and the tender are a fictional example. It is the sample bid you can open in the
              workspace.
            </p>
          </div>
        </div>
      </section>

      <section className="rule-thick mt-16 grid gap-6 pt-4 md:grid-cols-[200px_minmax(0,1fr)] md:gap-8">
        <p className="label-serif">How it works</p>
        <div>
          <ol className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(([t, d], i) => (
              <li key={t} className="border-t border-border py-4">
                <p className="id-mono">{`0${i + 1}`}</p>
                <h3 className="mt-2 text-2xl">{t}</h3>
                <p className="mt-2">{d}</p>
              </li>
            ))}
          </ol>
          <div className="mt-2 max-w-md">
            <ProofLine status="Covered" labels />
          </div>
          <p className="mt-6">
            <Link to="/docs" className={linkCls}>
              Read the two-minute visual guide
            </Link>
          </p>
        </div>
      </section>

      <section className="rule-thick mt-16 grid gap-6 pt-4 md:grid-cols-[200px_minmax(0,1fr)] md:gap-8">
        <p className="label-serif">Three things to try</p>
        <ul>
          {FEATURES.map((f) => (
            <li
              key={f.n}
              className="grid gap-2 border-b border-border py-6 md:grid-cols-[72px_minmax(0,1.2fr)_minmax(0,1.4fr)_auto] md:items-baseline md:gap-6"
            >
              <span className="text-2xl font-extrabold text-coral">{f.n}</span>
              <h3 className="text-xl md:text-2xl">{f.title}</h3>
              <p>{f.text}</p>
              <Link to={f.to} className={linkCls}>
                {f.link}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-16 border-4 border-foreground bg-card p-6 md:p-10">
        <h2 className="title max-w-3xl">
          AI agents prepare the work. A person makes the final decision.
        </h2>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/tour" className={btn("primary")}>
            Start the 60-second tour
          </Link>
          <Link to="/login" className={btn("line")}>
            Log in for demo
          </Link>
        </div>
      </section>
    </main>
  );
}
