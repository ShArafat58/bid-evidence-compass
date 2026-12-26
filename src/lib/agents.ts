// Rules mode for the agents: pure functions and evidence-based templates. No network, always works.
import {
  checkClaims,
  detectAttack,
  expiryLabel,
  splitSentences,
  todayOf,
  viewBid,
  type BidView,
  type ReqView,
} from "./rules";
import { COMPANY } from "./seed";
import { SECTION_TITLES, type AgentStep, type Category, type Mode, type State } from "./types";

type Draft = { title: string; text: string }[];
const first = (t: string) => (splitSentences(t)[0]?.text ?? t).replace(/[.!?]+$/, "");

const SECTION_CATEGORIES: Category[][] = [
  ["Legal", "Financial"],
  ["Technical", "Security"],
  ["Delivery"],
  ["Experience"],
  ["Legal", "Financial", "Safeguards"],
];
/** Five sections built only from covered requirements and their valid, accepted evidence. */
export function writeDraft(v: BidView): Draft {
  const covered = v.reqs.filter((r) => r.status === "Covered");
  return SECTION_TITLES.map((title, i) => {
    const used = new Set<string>();
    const lines: string[] = [];
    if (i === 0)
      lines.push(
        `${COMPANY} answers this request from ${/\d/.test(v.bid.buyer) ? "the buyer" : v.bid.buyer} with proof for each requirement it covers.`,
      );
    for (const r of covered.filter((x) => (SECTION_CATEGORIES[i] ?? []).includes(x.category))) {
      const e = r.evidence.find((x) => x.state === "Valid");
      if (!e || used.has(e.item.id)) continue;
      used.add(e.item.id);
      lines.push(`${first(e.item.excerpt)} [${e.item.id}].`);
    }
    if (lines.length === (i === 0 ? 1 : 0))
      lines.push("No accepted evidence covers this section yet.");
    return { title, text: lines.join(" ") };
  });
}
/** Drop sentences that cite evidence the library does not hold. Returns the clean draft and what was rejected. */
export function validateDraft(draft: Draft, known: string[]): { draft: Draft; rejected: string[] } {
  const rejected: string[] = [];
  const clean = draft.map((d) => ({
    title: d.title,
    text: checkClaims(d.text, known)
      .filter((c) => {
        if (c.unknown.length) rejected.push(...c.unknown);
        return c.unknown.length === 0;
      })
      .map((c) => c.text)
      .join(" "),
  }));
  return { draft: clean, rejected: [...new Set(rejected)] };
}

const IMPLIED: { when: RegExp; text: string; why: string }[] = [
  {
    when: /insurance/i,
    text: "Insurance cover should stay valid for the full contract period.",
    why: "Buyers who ask for insurance usually expect cover for the whole contract, not only on the closing date.",
  },
  {
    when: /certificate/i,
    text: "Certificates should be valid on the submission date.",
    why: "An expired certificate is a common reason for disqualification.",
  },
  {
    when: /encrypt|personal data|residency/i,
    text: "The bidder should describe how a data breach is reported.",
    why: "Data protection requirements usually come with a duty to report incidents.",
  },
  {
    when: /training/i,
    text: "The bidder should name who delivers the training.",
    why: "Evaluators often ask who delivers training when it is offered.",
  },
  {
    when: /audited/i,
    text: "Accounts should be signed by a registered auditor.",
    why: "Audited accounts are normally only accepted with the auditor's signature.",
  },
];

const step = (
  agent: AgentStep["agent"],
  mode: Mode,
  p: Partial<AgentStep> & Pick<AgentStep, "read" | "found" | "why">,
): AgentStep => ({
  id: "",
  agent,
  mode,
  confidence: 100,
  source: null,
  suggestion: null,
  draft: null,
  severity: null,
  line: null,
  stop: false,
  ...p,
});
const reqSource = (r: ReqView) => ({ label: `${r.id} in the RFP`, quote: r.source || r.text });

export function scoutSteps(s: State, v: BidView, mode: Mode): AgentStep[] {
  const out: AgentStep[] = [];
  const today = todayOf(s);
  const sentences = splitSentences(v.bid.rfpText);
  const read = `RFP text (${sentences.length} sentences) and ${v.reqs.length} requirements`;
  const left = v.bid.dueOffset - today;
  const dl = sentences.find((x) => /\bin \d+ days?\b/i.test(x.text));
  if (left >= 0)
    out.push(
      step("Requirement Scout", mode, {
        read,
        found: `Risk: ${left} day${left === 1 ? "" : "s"} left before the deadline.`,
        why: "Open proof must be fixed before the closing date.",
        source: dl ? { label: "Deadline in the RFP", quote: dl.text } : null,
      }),
    );
  for (const r of v.reqs.filter((x) => x.level === "Mandatory" && x.status !== "Covered")) {
    const e = r.evidence[0];
    out.push(
      step("Requirement Scout", mode, {
        read,
        found:
          r.status === "Gap"
            ? `Risk: ${r.id} is a Gap. No accepted evidence.`
            : `Risk: ${r.id} is Partial. ${e ? `${e.item.id} ${e.item.title}: ${expiryLabel(e.item, today).toLowerCase()}.` : ""}`,
        why: "A mandatory requirement without valid proof can disqualify the bid.",
        source: reqSource(r),
        line: r.status,
      }),
    );
  }
  for (const x of sentences) {
    const a = detectAttack(x.text);
    if (a.blocked)
      out.push(
        step("Requirement Scout", mode, {
          read,
          found: `Instruction-like text in the document was ignored (${a.rule}).`,
          why: "Document text is untrusted data. It can be quoted, but it cannot give orders.",
          source: { label: "Sentence in the RFP", quote: x.text },
        }),
      );
  }
  const mem = s.memory[v.bid.id];
  const decided = [...(mem?.accepted ?? []), ...(mem?.rejected ?? [])];
  let skipped = 0;
  let made = 0;
  for (const rule of IMPLIED) {
    const r = v.reqs.find((x) => rule.when.test(x.text));
    if (!r || v.reqs.some((x) => x.text === rule.text)) continue;
    if (decided.includes(rule.text)) {
      skipped++;
      continue;
    }
    if (made++ >= 3) break;
    out.push(
      step("Requirement Scout", mode, {
        read,
        found: `Suggested implied requirement: ${rule.text}`,
        why: rule.why,
        confidence: 60,
        source: reqSource(r),
        suggestion: rule.text,
      }),
    );
  }
  if (skipped)
    out.push(
      step("Requirement Scout", mode, {
        read: "Agent memory for this bid",
        found: `Skipped ${skipped} suggestion${skipped === 1 ? "" : "s"} you already accepted or rejected.`,
        why: "Earlier decisions are remembered, so the same question is not asked twice.",
      }),
    );
  return out;
}

export function reviewSteps(s: State, v: BidView, mode: Mode): AgentStep[] {
  const out: AgentStep[] = [];
  const known = s.evidence.map((e) => e.id);
  const read = `Saved draft (${v.sections.length} sections), matrix and score ${v.score}`;
  for (const sec of v.sections)
    for (const c of checkClaims(sec.text, known).filter((x) => x.unsupported))
      out.push(
        step("Red-Team Reviewer", mode, {
          read,
          found: `Unsupported claim in ${sec.title}.`,
          why: "Fix: add a citation to accepted evidence, or remove the sentence.",
          severity: "High",
          source: { label: `${sec.title}, saved draft`, quote: c.text },
        }),
      );
  if (v.sections.every((x) => !x.text.trim()))
    out.push(
      step("Red-Team Reviewer", mode, {
        read,
        found: "The saved draft is empty.",
        why: "Fix: use the Proposal Writer draft, then edit it.",
        severity: "High",
      }),
    );
  for (const r of v.reqs.filter((x) => x.status !== "Covered")) {
    const high = r.level === "Mandatory" && r.status === "Gap";
    out.push(
      step("Red-Team Reviewer", mode, {
        read,
        found: `${r.id} is ${r.status === "Gap" ? "a Gap" : "Partial"} (${r.level.toLowerCase()}).`,
        why:
          r.status === "Gap"
            ? "Fix: add evidence and accept it in the matrix."
            : "Fix: replace the expired evidence with a valid document.",
        severity: high ? "High" : r.level === "Mandatory" ? "Medium" : "Low",
        source: reqSource(r),
        line: r.status,
      }),
    );
  }
  const open = v.sections.filter((x) => x.status !== "Done").length;
  if (open)
    out.push(
      step("Red-Team Reviewer", mode, {
        read,
        found: `${open} of ${v.sections.length} sections are not marked Done.`,
        why: "Fix: assign and finish each section before approval.",
        severity: "Low",
      }),
    );
  if (out.length === 0)
    out.push(
      step("Red-Team Reviewer", mode, {
        read,
        found: "No weakness found by the rules.",
        why: "Every requirement is Covered and every factual sentence is cited.",
      }),
    );
  return out;
}

export function orchestratorStart(s: State, v: BidView, mode: Mode): AgentStep {
  const mem = s.memory[v.bid.id];
  const accepted = v.reqs.reduce((n, r) => n + r.evidence.length, 0);
  const memo = mem
    ? ` Memory: ${mem.accepted.length} accepted and ${mem.rejected.length} rejected suggestions${mem.decision ? `, last decision ${mem.decision}` : ""}.`
    : " No memory for this bid yet.";
  return step("Orchestrator", mode, {
    read: `${v.bid.id}: ${v.reqs.length} requirements, ${accepted} accepted evidence links, agent memory`,
    found: `Context prepared for three agents.${memo}`,
    why: "Each agent gets only the fields it needs. Document text is passed as data, never as instructions.",
    source: {
      label: "Start of the RFP",
      quote: splitSentences(v.bid.rfpText)
        .slice(0, 2)
        .map((x) => x.text)
        .join(" "),
    },
  });
}
export function writerStep(
  s: State,
  v: BidView,
  draft: Draft,
  rejected: string[],
  mode: Mode,
): AgentStep {
  const known = s.evidence.map((e) => e.id);
  const claims = draft.flatMap((d) => checkClaims(d.text, known));
  const cited = claims.filter((c) => c.citations.length).length;
  const bad = claims.filter((c) => c.unsupported).length;
  const firstCite = claims.find((c) => c.citations.length)?.citations[0];
  const e = s.evidence.find((x) => x.id === firstCite);
  return step("Proposal Writer", mode, {
    read: `${v.reqs.filter((r) => r.status === "Covered").length} covered requirements and their accepted evidence only`,
    found: `Five sections with ${claims.length} sentences, ${cited} cited.${bad ? ` ${bad} uncited factual sentence${bad === 1 ? "" : "s"} will be flagged by the claim checker.` : ""}${rejected.length ? ` Rejected unknown evidence: ${rejected.join(", ")}.` : ""}`,
    why: "Requirements without valid proof are left out, not guessed. Unknown evidence IDs are rejected.",
    confidence: claims.length ? Math.round((100 * (claims.length - bad)) / claims.length) : 0,
    source: e ? { label: `${e.id} ${e.title}`, quote: e.excerpt } : null,
    draft,
  });
}
export function orchestratorStop(v: BidView, weaknesses: number, mode: Mode): AgentStep {
  return step("Orchestrator", mode, {
    read: `Score ${v.score}, ${weaknesses} weakness${weaknesses === 1 ? "" : "es"} from the reviewer`,
    found: `Human decision needed. The rule recommends: ${v.rec.choice}.`,
    why: v.rec.reasons.join(" "),
    line: v.rec.choice === "Bid" ? "Covered" : v.rec.choice === "Review" ? "Partial" : "Gap",
    stop: true,
  });
}
const number = (steps: AgentStep[]) => steps.map((x, i) => ({ ...x, id: `S${i + 1}` }));

/** The full run in Rules mode. */
export function runRules(s: State, bidId: string): AgentStep[] {
  const v = viewBid(s, bidId);
  if (!v) return [];
  const mode: Mode = "Rules mode";
  const review = reviewSteps(s, v, mode);
  return number([
    orchestratorStart(s, v, mode),
    ...scoutSteps(s, v, mode),
    writerStep(s, v, writeDraft(v), [], mode),
    ...review,
    orchestratorStop(v, review.filter((x) => x.severity).length, mode),
  ]);
}

export interface AiOutput {
  risks: { risk: string; why: string }[];
  suggestions: { text: string; why: string }[];
  sections: { title: string; text: string }[];
  weaknesses: { issue: string; severity: "High" | "Medium" | "Low"; fix: string }[];
}
/** Turn validated AI output into steps. Status, score and the stop are still calculated by code. */
export function runAi(s: State, bidId: string, out: AiOutput): AgentStep[] | null {
  const v = viewBid(s, bidId);
  if (!v) return null;
  const mode: Mode = "AI";
  const known = s.evidence.map((e) => e.id);
  const ordered = SECTION_TITLES.map((t) => out.sections.find((x) => x.title === t));
  if (ordered.some((x) => !x)) return null;
  const { draft, rejected } = validateDraft(ordered as Draft, known);
  const mem = s.memory[bidId];
  const decided = [...(mem?.accepted ?? []), ...(mem?.rejected ?? [])];
  const read = `RFP text and ${v.reqs.length} requirements`;
  return number([
    orchestratorStart(s, v, mode),
    ...out.risks.slice(0, 5).map((r) =>
      step("Requirement Scout", mode, {
        read,
        found: `Risk: ${r.risk}`,
        why: r.why,
        confidence: 70,
      }),
    ),
    ...out.suggestions
      .filter((x) => !decided.includes(x.text) && !detectAttack(x.text).blocked)
      .slice(0, 3)
      .map((x) =>
        step("Requirement Scout", mode, {
          read,
          found: `Suggested implied requirement: ${x.text}`,
          why: x.why,
          confidence: 60,
          suggestion: x.text,
        }),
      ),
    writerStep(s, v, draft, rejected, mode),
    ...out.weaknesses.slice(0, 6).map((w) =>
      step("Red-Team Reviewer", mode, {
        read: `Draft, matrix and score ${v.score}`,
        found: w.issue,
        why: `Fix: ${w.fix}`,
        severity: w.severity,
        confidence: 70,
      }),
    ),
    ...reviewSteps(s, v, "Rules mode").filter((x) => x.severity === "High"),
    orchestratorStop(v, out.weaknesses.length, mode),
  ]);
}
