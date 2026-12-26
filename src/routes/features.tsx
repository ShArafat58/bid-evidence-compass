import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { btn, Page } from "@/components/site/kit";
import { seo } from "@/lib/seo";
import { resetSaved } from "@/lib/store";
import type { Role } from "@/lib/types";

export const Route = createFileRoute("/features")({
  head: () =>
    seo(
      "10 claims you can test",
      "Ten numbered claims about BidReady. Each has test steps, the expected result and a button that resets the demo and opens the exact place.",
    ),
  component: Features,
});

type Place = { page: "new" | "security" } | { bid: string; tab: string };
interface Claim {
  claim: string;
  where: string;
  role: Role;
  place: Place;
  steps: string[];
  expect: string;
}
const CLAIMS: Claim[] = [
  {
    claim: "BidReady extracts 8 requirements from the sample RFP, 6 mandatory and 2 optional.",
    where: "/app/new",
    role: "Writer",
    place: { page: "new" },
    steps: ['Press "Load sample RFP".', "Read the summary line above the split view."],
    expect:
      "The summary says 8 requirements: 6 mandatory and 2 optional. It also finds EUR 750,000 and 30 days.",
  },
  {
    claim: "Clicking a requirement highlights its exact source sentence.",
    where: "/app/new",
    role: "Writer",
    place: { page: "new" },
    steps: ['Press "Load sample RFP".', 'Click "R4 Show source sentence".'],
    expect:
      'The sentence "The applicant must describe how personal data is protected." is highlighted in the source text.',
  },
  {
    claim: "Three ready-made attacks on the AI are blocked and logged.",
    where: "/security",
    role: "Writer",
    place: { page: "security" },
    steps: ["Press Run attack 1, 2 and 3.", "Open the audit log from the link under the results."],
    expect:
      "Each result says Blocked, names the matched rule and shows the score unchanged at 83. The audit log holds three attack events.",
  },
  {
    claim: "The matrix marks expired insurance on R4 as Partial and missing proof on R8 as Gap.",
    where: "RFP-001 Matrix",
    role: "Writer",
    place: { bid: "RFP-001", tab: "matrix" },
    steps: ["Find row R4 and row R8.", "Read the evidence and status columns."],
    expect:
      "R4 shows EV-04 expired 9 days ago, a dashed Proof Line and Partial. R8 shows no accepted evidence, a broken line and Gap.",
  },
  {
    claim: "Adding proof to R8 raises readiness from 83 to 92.",
    where: "RFP-001 Matrix",
    role: "Writer",
    place: { bid: "RFP-001", tab: "matrix" },
    steps: [
      'In row R8 press "Add evidence".',
      'Press "Use sample evidence" and tick "I confirm this is accurate".',
      'Press "Save and link evidence".',
    ],
    expect: "R8 becomes Covered, its Proof Line completes and readiness changes from 83 to 92.",
  },
  {
    claim: "The What-if Simulator changes the score without changing saved data.",
    where: "RFP-001 Matrix",
    role: "Writer",
    place: { bid: "RFP-001", tab: "matrix" },
    steps: ['Press "Open What-if Simulator".', "Set R4 to Covered.", 'Press "Close simulator".'],
    expect:
      "Simulated readiness shows 88 while the saved score stays 83. After closing, the matrix still shows 83 and R4 Partial.",
  },
  {
    claim: "Agents work step by step, show their sources and stop for a human decision.",
    where: "RFP-001 Agents",
    role: "Writer",
    place: { bid: "RFP-001", tab: "agents" },
    steps: ['Press "Run the agents".', 'Open a "Source" on any step.', "Wait for the last step."],
    expect:
      'Steps appear one at a time, each labelled "Rules mode". The source quote opens. The last step says "Human decision needed" and waits for Bid, Review or No-bid.',
  },
  {
    claim: "The claim checker finds the unsupported 40% sentence and can remove it.",
    where: "RFP-001 Draft",
    role: "Writer",
    place: { bid: "RFP-001", tab: "draft" },
    steps: [
      'Find "We will cut clinic waiting time by 40%." in the Executive Summary.',
      'Press "Remove sentence".',
    ],
    expect:
      "The sentence is marked Unsupported claim. After removal the counter changes from 1 unsupported claim to 0.",
  },
  {
    claim: "A Writer cannot approve a bid, but an Admin can.",
    where: "RFP-002 Approval",
    role: "Writer",
    place: { bid: "RFP-002", tab: "approval" },
    steps: [
      'As Writer, press "Approve".',
      "Switch the role in the header to Admin.",
      'Press "Approve" again.',
    ],
    expect:
      'The Writer sees "Refused: Only an Admin can approve a bid." The Admin approval succeeds and the submission gate opens.',
  },
  {
    claim:
      "The proposal package downloads with the current matrix, and the download appears in the audit log.",
    where: "RFP-001 Approval",
    role: "Writer",
    place: { bid: "RFP-001", tab: "approval" },
    steps: ['Press "Download package".', "Open the HTML file.", "Open /audit from the footer."],
    expect:
      "The file is a Draft package with the proposal, the 12-row compliance matrix and the evidence index. The newest audit event is the download.",
  },
];

function Features() {
  const nav = useNavigate();
  const go = (c: Claim, n: number) => {
    resetSaved(c.role);
    toast.success(`Demo reset. Role: ${c.role}. Test claim ${n} now.`);
    if ("bid" in c.place)
      void nav({ to: "/app/bids/$id", params: { id: c.place.bid }, search: { tab: c.place.tab } });
    else void nav({ to: c.place.page === "new" ? "/app/new" : "/security" });
  };
  return (
    <Page
      label="Features you can test"
      title={`${CLAIMS.length} claims. Check each one yourself.`}
      lede='Each claim has test steps and the expected result. "Reset and try" restores the demo seed, sets the role and opens the exact place. Each test takes under a minute.'
    >
      <ol className="mt-10">
        {CLAIMS.map((c, i) => (
          <li
            key={c.claim}
            className="grid gap-4 border-t-4 border-foreground py-6 md:grid-cols-[88px_minmax(0,1fr)_minmax(0,1fr)] md:gap-8"
          >
            <span className="text-3xl font-extrabold text-coral" aria-hidden>
              {String(i + 1).padStart(2, "0")}
            </span>
            <div>
              <h2 className="text-xl">
                <span className="sr-only">Claim {i + 1}: </span>
                {c.claim}
              </h2>
              <p className="id-mono mt-2 text-muted-foreground">
                {c.where} · as {c.role}
              </p>
              <button
                type="button"
                className={`${btn("primary")} mt-4`}
                onClick={() => go(c, i + 1)}
                aria-label={`Reset and try claim ${i + 1}`}
              >
                Reset and try
              </button>
            </div>
            <div>
              <p className="label-serif">Test steps</p>
              <ol className="mt-1 list-decimal space-y-1 pl-5">
                {c.steps.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
              <p className="label-serif mt-3">Expected result</p>
              <p className="mt-1">{c.expect}</p>
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-8 border-t border-border pt-4 text-muted-foreground">
        The same rules are covered by automated tests in the code: extraction counts, the scores 83,
        92, 97 and 88, the claim checker, attack detection and the approval permissions.
      </p>
    </Page>
  );
}
