import { createFileRoute, Link, type LinkProps } from "@tanstack/react-router";
import { useState } from "react";
import { Block, btn, Id, linkCls, Page, ProofLine } from "@/components/site/kit";
import { addEvidence, resetDemo } from "@/lib/actions";
import { viewBid } from "@/lib/rules";
import { sampleEvidence } from "@/lib/samples";
import { seed } from "@/lib/seed";
import { seo } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/docs")({
  head: () =>
    seo(
      "How BidReady works",
      "A two-minute visual guide: the seven steps, the score, the agents, where your data goes, and honest limits.",
    ),
  component: Docs,
});

const LOSSES = [
  [
    "A requirement is missed",
    "A sentence with “must” sits on page 14 and nobody lists it.",
    "Every must, shall and should becomes a numbered requirement with its source sentence.",
  ],
  [
    "Proof has expired",
    "The insurance certificate ran out last week. The folder still looks complete.",
    "Expired evidence turns the requirement Partial and the Proof Line dashed.",
  ],
  [
    "A claim has no backing",
    "The draft promises a result that no document supports.",
    "The claim checker flags the sentence until it has a citation or is removed.",
  ],
];
type Step = {
  name: string;
  person: string;
  system: string;
  result: string;
  link: string;
  to: NonNullable<LinkProps["to"]>;
  tab?: string;
};
const FLOW: Step[] = [
  {
    name: "Read",
    person: "Pastes the tender text or loads a file.",
    system: "Splits it into sentences and keeps those with must, shall, should and similar words.",
    result: "A numbered list of requirements, each tied to its source sentence.",
    link: "Try it on a new bid",
    to: "/app/new",
  },
  {
    name: "Match",
    person: "Adds evidence or accepts a suggestion for each requirement.",
    system: "Calculates Covered, Partial or Gap from accepted, unexpired evidence.",
    result: "A matrix where every row shows its Proof Line.",
    link: "Open the matrix",
    to: "/app/bids/$id",
    tab: "matrix",
  },
  {
    name: "Score",
    person: "Reads the score and the top three actions.",
    system: "Weights mandatory 3 and optional 1, then recommends Bid, Review or No-bid.",
    result: "A readiness score with its arithmetic shown.",
    link: "See the score",
    to: "/app/bids/$id",
    tab: "matrix",
  },
  {
    name: "Draft",
    person: "Runs the agents and presses “Use this draft”.",
    system: "Writes five sections from accepted evidence only, with citations.",
    result: "A proposal where every factual sentence names its proof.",
    link: "Run the agents",
    to: "/app/bids/$id",
    tab: "agents",
  },
  {
    name: "Check",
    person: "Adds a citation or removes each flagged sentence.",
    system: "Flags uncited sentences with digits, percentages or promise words.",
    result: "Zero unsupported claims.",
    link: "Open the draft",
    to: "/app/bids/$id",
    tab: "draft",
  },
  {
    name: "Approve",
    person: "A Writer requests approval. An Admin approves or returns it.",
    system: "Refuses approval while proof is incomplete, and cancels it after any edit.",
    result: "A recorded human approval.",
    link: "Open approval",
    to: "/app/bids/$id",
    tab: "approval",
  },
  {
    name: "Submit",
    person: "Presses Submit and downloads the package.",
    system: "Opens the gate only when all three conditions are met.",
    result: "A simulated submission and an HTML package.",
    link: "See the pipeline",
    to: "/app/pipeline",
  },
];
const FAQS = [
  [
    "Does BidReady use AI to decide if I am ready?",
    "No. Extraction, status, score and the submission gate are plain code. AI is optional and only helps with risks, draft text and review notes.",
  ],
  [
    "Where is my data?",
    "In your browser's storage. Nothing is sent anywhere unless you switch on AI mode and agree; then the bid text goes to the AI through this app's server.",
  ],
  [
    "Can I use my own tender?",
    "Yes. Paste the text or load a .txt or .md file on the New bid page. PDF import is planned.",
  ],
  [
    "What happens if the AI is unavailable?",
    "Rules mode runs instead. It needs no network and gives the same kind of steps from rules and templates.",
  ],
  [
    "Is the submission real?",
    "No. Submit is a simulation that changes the stage. Nothing is sent to a buyer.",
  ],
];

function Docs() {
  const [step, setStep] = useState(0);
  const s0 = resetDemo(seed());
  const s1 = addEvidence(s0, sampleEvidence({ id: "R8", text: "residency" }), "RFP-001/R8");
  const s2 = addEvidence(s1, sampleEvidence({ id: "R4", text: "insurance" }), "RFP-001/R4");
  const bars = [
    {
      score: viewBid(s0, "RFP-001")?.score ?? 0,
      label: "Start",
      why: "R4 is Partial (expired insurance) and R8 is a Gap.",
    },
    {
      score: viewBid(s1, "RFP-001")?.score ?? 0,
      label: "Proof for R8",
      why: "A data residency plan is attached, so R8 becomes Covered.",
    },
    {
      score: viewBid(s2, "RFP-001")?.score ?? 0,
      label: "Valid insurance for R4",
      why: "A renewed certificate replaces the expired one. Only optional R12 is still open.",
    },
  ];
  const cur = FLOW[step] ?? FLOW[0]!;
  const box = "border border-foreground bg-card p-3";
  return (
    <Page
      label="Visual guide · two minutes"
      title="How BidReady works"
      lede="BidReady helps a small team answer a tender. It lists what the buyer asks for, shows the proof you have, and stops you from sending a bid you cannot back up."
    >
      <Block label="Before and after" title="Three ways teams lose bids">
        <figure>
          <div className="grid gap-0">
            {LOSSES.map(([t, before, after], i) => (
              <div
                key={t}
                className="grid gap-3 border-b border-border py-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-8"
              >
                <div>
                  <p className="font-extrabold">{t}</p>
                  <p className="mt-1">{before}</p>
                  <ProofLine status="Gap" className="mt-3 max-w-48" />
                </div>
                <div>
                  <p className="label-serif">With BidReady</p>
                  <p className="mt-1">{after}</p>
                  <ProofLine status={i === 1 ? "Partial" : "Covered"} className="mt-3 max-w-48" />
                </div>
              </div>
            ))}
          </div>
          <figcaption className="mt-3 text-sm text-muted-foreground">
            Each common failure on the left is matched by one check on the right.
          </figcaption>
        </figure>
      </Block>

      <Block label="The seven steps" title="Click a step">
        <figure>
          <ol
            className="grid grid-cols-2 gap-y-3 sm:grid-cols-4 lg:grid-cols-7"
            aria-label="Workflow steps"
          >
            {FLOW.map((f, i) => (
              <li key={f.name} className="relative">
                <span
                  className={cn(
                    "absolute top-[7px] right-0 left-0 border-t-[3px]",
                    i < step ? "border-coral" : "border-dashed border-input",
                  )}
                  aria-hidden
                />
                <button
                  type="button"
                  aria-pressed={i === step}
                  onClick={() => setStep(i)}
                  className="relative flex cursor-pointer flex-col items-start gap-2 pr-3 text-left"
                >
                  <span
                    className={cn(
                      "size-4 rounded-full border-[3px]",
                      i === step
                        ? "border-foreground bg-foreground"
                        : i < step
                          ? "border-coral bg-coral"
                          : "border-input bg-background",
                    )}
                    aria-hidden
                  />
                  <span
                    className={cn(
                      "text-lg",
                      i === step ? "font-extrabold" : "font-medium text-muted-foreground",
                    )}
                  >
                    <span className="id-mono mr-1">{i + 1}</span>
                    {f.name}
                  </span>
                </button>
              </li>
            ))}
          </ol>
          <div
            className="mt-5 grid gap-4 border-4 border-foreground bg-card p-5 md:grid-cols-3"
            aria-live="polite"
          >
            <div>
              <p className="label-serif">The person</p>
              <p className="mt-1">{cur.person}</p>
            </div>
            <div>
              <p className="label-serif">The system</p>
              <p className="mt-1">{cur.system}</p>
            </div>
            <div>
              <p className="label-serif">The result</p>
              <p className="mt-1">{cur.result}</p>
              {cur.to === "/app/bids/$id" ? (
                <Link
                  to="/app/bids/$id"
                  params={{ id: "RFP-001" }}
                  search={{ tab: cur.tab ?? "matrix" }}
                  className={cn(btn("line", true), "mt-3")}
                >
                  {cur.link}
                </Link>
              ) : (
                <Link to={cur.to} className={cn(btn("line", true), "mt-3")}>
                  {cur.link}
                </Link>
              )}
            </div>
          </div>
          <figcaption className="mt-3 text-sm text-muted-foreground">
            Seven steps from tender text to submission; each has one job for the person and one for
            the system.
          </figcaption>
        </figure>
      </Block>

      <Block label="The score" title="83, then 92, then 97">
        <figure>
          <div
            className="grid grid-cols-3 items-end gap-4 border-b-4 border-foreground md:gap-8"
            role="img"
            aria-label={`Bar chart of readiness: ${bars.map((b) => `${b.label} ${b.score}`).join(", ")}`}
          >
            {bars.map((b, i) => (
              <div key={b.label} className="flex flex-col items-start">
                <span className="text-2xl font-extrabold md:text-3xl">{b.score}</span>
                <span
                  className={cn(
                    "w-full border border-b-0 border-foreground",
                    i === 2 ? "bg-coral" : i === 1 ? "bg-highlight" : "bg-card",
                  )}
                  style={{ height: `${(b.score - 60) * 5}px` }}
                />
              </div>
            ))}
          </div>
          <ol className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-3 md:gap-8">
            {bars.map((b) => (
              <li key={b.label}>
                <p className="font-medium">{b.label}</p>
                <p className="text-sm">{b.why}</p>
              </li>
            ))}
          </ol>
          <figcaption className="mt-3 text-sm text-muted-foreground">
            The three numbers are calculated on this page by the real scoring function from the
            sample bid. Score = 100 × (sum of weight × value) ÷ (sum of weights). Mandatory weighs
            3, optional 1. Covered is 1, Partial 0.5, Gap 0.
          </figcaption>
        </figure>
      </Block>

      <Block label="The agents" title="Who does what">
        <figure>
          <div className="grid gap-3">
            <div className={cn(box, "border-4")}>
              <p className="font-extrabold">Orchestrator</p>
              <p className="text-sm">
                Passes structured context to each agent, records the run and stops for a person.
              </p>
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              {[
                [
                  "Requirement Scout",
                  "Reads the RFP and requirements. Returns risks and implied requirements.",
                  "You accept or reject each suggestion.",
                ],
                [
                  "Proposal Writer",
                  "Reads covered requirements and accepted evidence only. Returns five cited sections.",
                  "You press “Use this draft”, or do not.",
                ],
                [
                  "Red-Team Reviewer",
                  "Reads the draft, matrix and score. Returns weaknesses, severity and fixes.",
                  "It never edits. You fix what you agree with.",
                ],
              ].map(([n, d, h]) => (
                <div key={n} className={box}>
                  <p className="font-extrabold">{n}</p>
                  <p className="mt-1 text-sm">{d}</p>
                  <p className="mt-2 border-t border-border pt-2 text-sm font-medium">
                    Human decision: {h}
                  </p>
                </div>
              ))}
            </div>
            <ProofLine status="Partial" labels className="max-w-md" />
            <div className="grid gap-3 md:grid-cols-2">
              <div className={box}>
                <p className="font-extrabold">Rules mode (default)</p>
                <p className="text-sm">
                  Pure functions and evidence-based templates. No network. Always works. AI mode is
                  optional and falls back to this.
                </p>
              </div>
              <div className={cn(box, "bg-highlight")}>
                <p className="font-extrabold">Human decision needed</p>
                <p className="text-sm">
                  The run ends here. A person records Bid, Review or No-bid, and only an Admin can
                  approve.
                </p>
              </div>
            </div>
          </div>
          <figcaption className="mt-3 text-sm text-muted-foreground">
            One orchestrator runs three specialists in order, and every path ends with a person; the
            dashed line shows the decision is still open.
          </figcaption>
        </figure>
      </Block>

      <Block label="Your data" title="What stays and what is sent">
        <figure>
          <div className="grid gap-4 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
            <div className={cn(box, "border-4")}>
              <p className="label-serif">Stays in your browser, always</p>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                <li>Bids, requirements, evidence and links</li>
                <li>Draft sections and comments</li>
                <li>Agent runs and memory</li>
                <li>The audit log and your demo role</li>
              </ul>
            </div>
            <div className={cn(box, "border-dashed")}>
              <p className="label-serif">Sent only after you consent to AI mode</p>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                <li>The RFP text of one bid</li>
                <li>Its requirement texts and statuses</li>
                <li>Evidence titles and excerpts</li>
              </ul>
              <p className="mt-2 text-sm">
                At most 12,000 characters, through this app's server to Lovable's built-in AI.
              </p>
            </div>
          </div>
          <figcaption className="mt-3 text-sm text-muted-foreground">
            Everything lives in the browser; the dashed box leaves it only when you switch on AI and
            agree.
          </figcaption>
        </figure>
      </Block>

      <Block label="Short guides" title="Writer and Admin">
        <div className="grid gap-8 md:grid-cols-2">
          <div>
            <h3 className="text-xl">Writer</h3>
            <ol className="mt-2 list-decimal space-y-1 pl-5">
              <li>Create a bid from the tender text.</li>
              <li>In the matrix, add or accept evidence until mandatory rows are Covered.</li>
              <li>Run the agents and use the draft.</li>
              <li>Clear every unsupported claim.</li>
              <li>Request approval.</li>
            </ol>
            <Link to="/demo-user" className={cn(linkCls, "mt-3 inline-block")}>
              Open as demo Writer
            </Link>
          </div>
          <div>
            <h3 className="text-xl">Admin</h3>
            <ol className="mt-2 list-decimal space-y-1 pl-5">
              <li>Open the approval queue on the admin page.</li>
              <li>Check the three gate conditions on the bid.</li>
              <li>Approve, or return with a comment.</li>
              <li>Submit (simulated) and download the package.</li>
              <li>Review the audit log.</li>
            </ol>
            <Link to="/demo-admin" className={cn(linkCls, "mt-3 inline-block")}>
              Open as demo Admin
            </Link>
          </div>
        </div>
      </Block>

      <Block label="Honest limits" title="What this demo does not do">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            There are no real accounts. Roles are a simulation and data is not shared between people
            or devices.
          </li>
          <li>It reads pasted text and .txt or .md files only. PDF import is planned.</li>
          <li>
            Extraction is keyword rules. A requirement phrased without must, shall, should and
            similar words is missed until you add it by hand.
          </li>
          <li>
            Evidence is a title and an excerpt you type. Files are not uploaded and nothing verifies
            that a document is genuine.
          </li>
          <li>Submission is simulated. Nothing is sent to a buyer.</li>
          <li>
            The attack detector knows a short list of patterns. See{" "}
            <Link to="/security" className={linkCls}>
              Security
            </Link>
            .
          </li>
        </ul>
      </Block>

      <Block label="Questions" title="Five FAQs">
        <dl>
          {FAQS.map(([q, a], i) => (
            <div
              key={q}
              className="grid gap-1 border-b border-border py-4 md:grid-cols-[32px_minmax(0,1fr)_minmax(0,1.4fr)] md:gap-6"
            >
              <Id>{i + 1}</Id>
              <dt className="font-extrabold">{q}</dt>
              <dd>{a}</dd>
            </div>
          ))}
        </dl>
      </Block>
    </Page>
  );
}
