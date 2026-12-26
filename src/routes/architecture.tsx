import { createFileRoute } from "@tanstack/react-router";
import { ArrowDown } from "lucide-react";
import { Block, Page, ProofLine } from "@/components/site/kit";
import { seo } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/architecture")({
  head: () =>
    seo(
      "Architecture",
      "How BidReady is put together: interface, store, rule engine, agents, one server function and human approval, with one request traced end to end.",
    ),
  component: Architecture,
});

const PARTS = [
  {
    name: "Interface",
    where: "Browser",
    text: "Pages and small shared components: matrix, draft, agent timeline, approval. It shows state and calls action functions. It holds no rules.",
  },
  {
    name: "Store",
    where: "Browser",
    text: "One typed store saved in versioned local storage. Every change goes through shared action functions that check the role and write the audit log.",
  },
  {
    name: "Rule engine",
    where: "Browser",
    text: "Pure functions: extraction, status, readiness, recommendation, claim checker, attack detection, permissions and the submission gate.",
  },
  {
    name: "Agents",
    where: "Browser",
    text: "Orchestrator, Scout, Writer and Reviewer. In Rules mode they are functions over the store and the rule engine.",
  },
  {
    name: "Server function",
    where: "Server",
    text: "One function, used only in AI mode after consent. It caps the input at 12,000 characters, calls Lovable's built-in AI with a key kept on the server, and validates the answer.",
    dashed: true,
  },
  {
    name: "Human approval",
    where: "Person",
    text: "A person accepts suggestions, adopts the draft, records the bid decision and, as Admin, approves. Nothing reaches Submitted without it.",
    strong: true,
  },
];
const FLOW = [
  ["Interface", "The Writer presses “Save and link evidence” for R8."],
  [
    "Store",
    "The addEvidence action checks the role, adds EV-12, links it to R8 and writes two audit events.",
  ],
  [
    "Rule engine",
    "Status for R8 is recalculated: accepted, approved, unexpired evidence means Covered.",
  ],
  ["Rule engine", "Readiness is recalculated from all twelve rows: 83 becomes 92."],
  ["Store", "If the bid had been approved, the approval is cancelled and the reason is saved."],
  [
    "Interface",
    "The row redraws: the Proof Line completes and the score updates. Nothing left the browser.",
  ],
];

function Architecture() {
  return (
    <Page
      label="Architecture"
      title="Small parts, one direction"
      lede="The interface asks, the store changes, the rule engine calculates and a person decides. AI sits at the side and is optional."
    >
      <Block label="Diagram" title="Six parts">
        <figure>
          <ol className="grid gap-0">
            {PARTS.map((p, i) => (
              <li key={p.name}>
                <div
                  className={cn(
                    "grid gap-2 bg-card p-4 md:grid-cols-[200px_minmax(0,1fr)] md:gap-6",
                    p.strong
                      ? "border-4 border-foreground bg-highlight"
                      : p.dashed
                        ? "border border-dashed border-foreground"
                        : "border border-foreground",
                  )}
                >
                  <div>
                    <p className="text-xl font-extrabold">{p.name}</p>
                    <p className="label-serif text-base">
                      {p.where}
                      {p.dashed ? " · optional" : ""}
                    </p>
                  </div>
                  <p>{p.text}</p>
                </div>
                {i < PARTS.length - 1 && (
                  <ArrowDown className="mx-auto my-1 size-5 text-coral" aria-hidden />
                )}
              </li>
            ))}
          </ol>
          <ProofLine status="Covered" labels className="mt-6 max-w-md" />
          <figcaption className="mt-3 text-sm text-muted-foreground">
            Six parts in one column: four run in the browser, the dashed server function is used
            only in AI mode, and the path ends at a person.
          </figcaption>
        </figure>
      </Block>
      <Block label="One request" title="Adding proof to R8">
        <ol>
          {FLOW.map(([part, text], i) => (
            <li
              key={i}
              className="grid gap-1 border-b border-border py-3 md:grid-cols-[32px_130px_minmax(0,1fr)] md:gap-6"
            >
              <span className="id-mono">{i + 1}</span>
              <span className="font-extrabold">{part}</span>
              <span>{text}</span>
            </li>
          ))}
        </ol>
      </Block>
      <Block label="Stack" title="What it is built with">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            TypeScript, React and TanStack Start, with server-rendered pages so each address works
            by direct link.
          </li>
          <li>Tailwind CSS with one set of design tokens. No chart, state or animation library.</li>
          <li>
            Automated tests cover the rule engine: extraction counts, scores, claim checking, attack
            detection and permissions.
          </li>
          <li>Demo roles are a simulation, not real authentication.</li>
        </ul>
      </Block>
    </Page>
  );
}
