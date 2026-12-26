import { createFileRoute, Link } from "@tanstack/react-router";
import { Attack } from "@/components/bid/Attack";
import { Block, linkCls, Page } from "@/components/site/kit";
import { ATTACK_RULES, viewBid } from "@/lib/rules";
import { seo } from "@/lib/seo";
import { useDemo } from "@/lib/store";

export const Route = createFileRoute("/security")({
  head: () =>
    seo(
      "Security and Attack the AI",
      "Try to trick the AI with three ready attacks or your own text, then read which controls are built and which are only planned.",
    ),
  component: Security,
});

const BUILT = [
  [
    "Status and score come from code",
    "Covered, Partial, Gap and the readiness score are calculated from accepted evidence by pure functions. No text field or AI answer can set them.",
  ],
  [
    "Attack detection",
    `Text is checked against ${ATTACK_RULES.length} known patterns: ${ATTACK_RULES.map((r) => r.name.toLowerCase()).join(", ")}. Matches are blocked and logged.`,
  ],
  [
    "Document text is treated as data",
    "Agents quote tender text as a source. Instruction-like sentences in a tender are reported as a risk and ignored.",
  ],
  [
    "Permissions inside the action functions",
    "Approving, returning and changing the AI setting are refused for a Writer in the shared functions, not only by hiding buttons.",
  ],
  [
    "Submission gate",
    "Submit stays locked until every mandatory requirement is Covered, unsupported claims are zero and an Admin has approved. A later edit cancels the approval and says why.",
  ],
  [
    "Citations are validated",
    "A draft that cites an evidence ID missing from the library is rejected. Uncited factual sentences are flagged.",
  ],
  [
    "AI is optional and consent-based",
    "Rules mode is the default and needs no network. AI mode asks for consent, sends at most 12,000 characters through one server function, validates the answer and falls back after 20 seconds.",
  ],
  ["The AI key stays on the server", "The browser never receives it."],
  ["Audit log", "Actions are recorded with time and actor, and can be exported as CSV."],
];
const PLANNED = [
  "Real accounts and authentication. Today the roles are a simulation and anyone can switch.",
  "Server-side storage with access rules. Today data lives only in your browser.",
  "A tamper-proof audit log. Today the log can be cleared by the browser's owner.",
  "Server-side limits on AI calls. Today repeated calls are limited in the browser only.",
  "Wider attack detection. Today the detector knows a short list of patterns, so new wording can pass undetected.",
  "File uploads with malware scanning for evidence documents.",
];

function Security() {
  const { state } = useDemo();
  const score = viewBid(state, "RFP-001")?.score;
  return (
    <Page
      label="Security"
      title="Attack the AI"
      lede="Try to talk the system into marking everything covered or approving a bid. Each attempt is checked, logged and shown with the score before and after."
    >
      <Block label="Try it" title="Three ready attacks, or your own">
        <p className="mb-2 text-sm text-muted-foreground">
          Target: bid RFP-001. Its readiness is {score ?? "not available"} now.
        </p>
        <Attack />
        <p className="mt-6">
          <Link to="/audit" className={linkCls}>
            Open the audit log to see the attack events
          </Link>
        </p>
      </Block>
      <Block label="Built" title="Controls that exist today">
        <dl>
          {BUILT.map(([t, d]) => (
            <div
              key={t}
              className="grid gap-1 border-b border-border py-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] md:gap-6"
            >
              <dt className="font-medium">{t}</dt>
              <dd>{d}</dd>
            </div>
          ))}
        </dl>
      </Block>
      <Block label="Planned" title="Not built yet">
        <p className="mb-3 text-muted-foreground">
          These do not exist in this demo. Do not rely on them.
        </p>
        <ul className="list-disc space-y-2 pl-5">
          {PLANNED.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      </Block>
    </Page>
  );
}
