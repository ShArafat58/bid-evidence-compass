// Shared action functions. Each one takes a state and returns a new state, checks permissions itself
// and writes the audit log. The saved store and the in-memory tour both use these same functions.
import {
  can,
  categorize,
  levelOf,
  moveBlocked,
  viewBid,
  type Action,
  type Extracted,
} from "./rules";
import { seed } from "./seed";
import {
  SECTION_TITLES,
  type AgentRun,
  type AuditEvent,
  type Category,
  type Choice,
  type Level,
  type Memory,
  type Role,
  type SectionStatus,
  type Stage,
  type State,
} from "./types";

export class Denied extends Error {}

export const actorOf = (s: State) => s.members.find((m) => m.role === s.role)?.name ?? s.role;

function log(
  s: State,
  type: AuditEvent["type"],
  detail: string,
  bidId: string | null = null,
): State {
  const e: AuditEvent = {
    id: `A-${s.audit.length + 1}`,
    at: Date.now(),
    actor: actorOf(s),
    role: s.role,
    type,
    detail,
    bidId,
  };
  return { ...s, audit: [...s.audit, e].slice(-500) };
}
function need(s: State, action: Action) {
  if (!can(s.role, action))
    throw new Denied(
      `A ${s.role} cannot do this. ${s.role === "Writer" ? "Switch to Admin to continue." : ""}`.trim(),
    );
}
const mapBid = (
  s: State,
  bidId: string,
  f: (b: State["bids"][number]) => State["bids"][number],
): State => ({
  ...s,
  bids: s.bids.map((b) => (b.id === bidId ? f(b) : b)),
});
/** Any later edit cancels an approval and records why. */
function invalidate(s: State, bidId: string, reason: string): State {
  const b = s.bids.find((x) => x.id === bidId);
  if (!b || b.approval.state !== "approved" || b.stage !== "Approved") return s;
  const next = mapBid(s, bidId, (x) => ({
    ...x,
    stage: "Draft",
    approval: { state: "none", by: null, at: null, comment: null },
    approvalNote: `Approval was cancelled because ${reason}.`,
  }));
  return log(next, "approval", `Approval cancelled: ${reason}`, bidId);
}
const bidOfReq = (key: string) => key.split("/")[0] ?? "";
const nextNum = (ids: string[]) =>
  Math.max(0, ...ids.map((i) => Number(i.replace(/\D/g, "")) || 0)) + 1;

export function setRole(s: State, role: Role): State {
  if (s.role === role) return s;
  return log({ ...s, role }, "role", `Demo role switched to ${role}`);
}
export function resetDemo(s: State): State {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  const fresh = { ...seed(), firstVisit: d.getTime(), role: s.role };
  return log(fresh, "reset", "Demo data restored to the seed");
}

/* ----- bids and requirements ----- */

export interface NewBid {
  title: string;
  buyer: string;
  text: string;
  requirements: Extracted[];
  budget: { currency: string; amount: number } | null;
  days: number | null;
}
export function createBid(s: State, n: NewBid): { state: State; id: string } {
  need(s, "editRequirements");
  const id = `RFP-${String(nextNum(s.bids.map((b) => b.id))).padStart(3, "0")}`;
  const owner = s.members.find((m) => m.role === s.role)?.id ?? "m2";
  let next: State = {
    ...s,
    bids: [
      ...s.bids,
      {
        id,
        title: n.title || "Untitled bid",
        buyer: n.buyer || "Buyer not stated",
        country: "Not stated",
        currency: n.budget?.currency ?? "USD",
        amount: n.budget?.amount ?? null,
        dueOffset:
          (s.firstVisit == null ? 0 : Math.floor((Date.now() - s.firstVisit) / 86_400_000)) +
          (n.days ?? 30),
        tz: "UTC",
        stage: "Draft",
        rfpText: n.text,
        approval: { state: "none", by: null, at: null, comment: null },
        approvalNote: null,
        decision: null,
      },
    ],
    requirements: [
      ...s.requirements,
      ...n.requirements.map((r, i) => ({
        ...r,
        id: `R${i + 1}`,
        key: `${id}/R${i + 1}`,
        bidId: id,
        ownerId: owner,
      })),
    ],
    sections: [
      ...s.sections,
      ...SECTION_TITLES.map((title, i) => ({
        id: `${id}/S${i + 1}`,
        bidId: id,
        title,
        text: "",
        assigneeId: owner,
        status: "To do" as SectionStatus,
      })),
    ],
  };
  const m = n.requirements.filter((r) => r.level === "Mandatory").length;
  next = log(
    next,
    "extraction",
    `Created ${id} with ${n.requirements.length} requirements, ${m} mandatory and ${n.requirements.length - m} optional`,
    id,
  );
  return { state: next, id };
}
export function addRequirement(
  s: State,
  bidId: string,
  text: string,
  level: Level,
  category: Category,
): State {
  need(s, "editRequirements");
  const mine = s.requirements.filter((r) => r.bidId === bidId);
  const id = `R${nextNum(mine.map((r) => r.id))}`;
  const owner = s.members.find((m) => m.role === s.role)?.id ?? "m2";
  const next = {
    ...s,
    requirements: [
      ...s.requirements,
      { key: `${bidId}/${id}`, bidId, id, text, level, category, ownerId: owner, source: "" },
    ],
  };
  return invalidate(
    log(next, "extraction", `Requirement ${id} added by hand`, bidId),
    bidId,
    `requirement ${id} was added`,
  );
}
export function setOwner(s: State, key: string, ownerId: string): State {
  need(s, "editRequirements");
  return { ...s, requirements: s.requirements.map((r) => (r.key === key ? { ...r, ownerId } : r)) };
}

/* ----- evidence ----- */

export interface NewEvidence {
  title: string;
  type: string;
  excerpt: string;
  expiryOffset: number | null;
  confirmed: boolean;
}
export function addEvidence(s: State, n: NewEvidence, reqKey: string | null): State {
  need(s, "manageEvidence");
  if (!n.confirmed) throw new Denied("Confirm that the evidence is accurate before saving.");
  if (!n.title.trim() || !n.excerpt.trim())
    throw new Denied("Evidence needs a title and an excerpt.");
  const id = `EV-${String(nextNum(s.evidence.map((e) => e.id))).padStart(2, "0")}`;
  let next: State = {
    ...s,
    evidence: [
      ...s.evidence,
      {
        id,
        title: n.title.trim(),
        type: n.type,
        excerpt: n.excerpt.trim(),
        expiryOffset: n.expiryOffset,
        review: "approved",
      },
    ],
  };
  next = log(
    next,
    "evidence",
    `${id} "${n.title.trim()}" added to the library`,
    reqKey ? bidOfReq(reqKey) : null,
  );
  return reqKey ? linkEvidence(next, reqKey, id) : next;
}
export function linkEvidence(s: State, reqKey: string, evidenceId: string): State {
  need(s, "manageEvidence");
  if (!s.evidence.some((e) => e.id === evidenceId))
    throw new Denied(`Unknown evidence ${evidenceId}.`);
  if (s.links.some((l) => l.reqKey === reqKey && l.evidenceId === evidenceId)) return s;
  const bidId = bidOfReq(reqKey);
  const rid = reqKey.split("/")[1] ?? reqKey;
  const next = {
    ...s,
    links: [
      ...s.links,
      { id: `L-${s.links.length + 1}-${Date.now()}`, reqKey, evidenceId, accepted: true },
    ],
  };
  return invalidate(
    log(next, "link", `${evidenceId} accepted as proof for ${rid}`, bidId),
    bidId,
    `evidence for ${rid} changed`,
  );
}
export function unlinkEvidence(s: State, linkId: string): State {
  need(s, "manageEvidence");
  const l = s.links.find((x) => x.id === linkId);
  if (!l) return s;
  const bidId = bidOfReq(l.reqKey);
  const rid = l.reqKey.split("/")[1] ?? l.reqKey;
  const next = { ...s, links: s.links.filter((x) => x.id !== linkId) };
  return invalidate(
    log(next, "link", `${l.evidenceId} removed from ${rid}`, bidId),
    bidId,
    `evidence for ${rid} changed`,
  );
}

/* ----- draft ----- */

export function setSectionText(s: State, id: string, text: string, note: string | null): State {
  need(s, "editDraft");
  const sec = s.sections.find((x) => x.id === id);
  if (!sec || sec.text === text) return note && sec ? log(s, "draft", note, sec.bidId) : s;
  let next: State = { ...s, sections: s.sections.map((x) => (x.id === id ? { ...x, text } : x)) };
  if (note) next = log(next, "draft", note, sec.bidId);
  return invalidate(next, sec.bidId, `the draft section "${sec.title}" was edited`);
}
export function setSectionMeta(
  s: State,
  id: string,
  patch: { assigneeId?: string; status?: SectionStatus },
): State {
  need(s, "editDraft");
  return { ...s, sections: s.sections.map((x) => (x.id === id ? { ...x, ...patch } : x)) };
}
export function adoptDraft(
  s: State,
  bidId: string,
  draft: { title: string; text: string }[],
  mode: string,
): State {
  need(s, "editDraft");
  const known = s.evidence.map((e) => e.id);
  for (const d of draft)
    for (const m of d.text.matchAll(/\[(EV-\d+)\]/g))
      if (!known.includes(m[1] ?? ""))
        throw new Denied(`The draft cites unknown evidence ${m[1]}. It was rejected.`);
  const next = {
    ...s,
    sections: s.sections.map((x) => {
      const d = x.bidId === bidId ? draft.find((y) => y.title === x.title) : undefined;
      return d ? { ...x, text: d.text, status: "In review" as SectionStatus } : x;
    }),
  };
  return invalidate(
    log(next, "draft", `Agent draft adopted (${mode})`, bidId),
    bidId,
    "the draft was replaced",
  );
}
export function addComment(s: State, sectionId: string, text: string): State {
  need(s, "editDraft");
  if (!text.trim()) return s;
  const authorId = s.members.find((m) => m.role === s.role)?.id ?? "m2";
  return {
    ...s,
    comments: [
      ...s.comments,
      {
        id: `C-${nextNum(s.comments.map((c) => c.id))}`,
        sectionId,
        authorId,
        text: text.trim(),
        resolved: false,
        at: Date.now(),
      },
    ],
  };
}
export function resolveComment(s: State, id: string): State {
  need(s, "editDraft");
  return {
    ...s,
    comments: s.comments.map((c) => (c.id === id ? { ...c, resolved: !c.resolved } : c)),
  };
}

/* ----- approval, stage and submission ----- */

export function moveStage(
  s: State,
  bidId: string,
  to: Stage,
  comment: string | null = null,
): State {
  const v = viewBid(s, bidId);
  if (!v) throw new Denied("Bid not found.");
  const why = moveBlocked(v, to, s.role);
  if (why) throw new Denied(why);
  const who = actorOf(s);
  const at = Date.now();
  let next = s;
  switch (to) {
    case "In review":
      need(s, "requestApproval");
      next = mapBid(s, bidId, (b) => ({
        ...b,
        stage: to,
        approvalNote: null,
        approval: { state: "requested", by: who, at, comment: null },
      }));
      next = log(next, "approval", "Approval requested", bidId);
      break;
    case "Approved":
      need(s, "approve");
      next = mapBid(s, bidId, (b) => ({
        ...b,
        stage: to,
        approvalNote: null,
        approval: { state: "approved", by: who, at, comment },
      }));
      next = log(next, "approval", `Approved by ${who}`, bidId);
      break;
    case "Draft": {
      const returned = v.bid.stage === "In review" && can(s.role, "approve");
      next = mapBid(s, bidId, (b) => ({
        ...b,
        stage: to,
        approvalNote: returned
          ? null
          : v.bid.approval.state === "none"
            ? b.approvalNote
            : "Approval was cancelled because the bid was moved back to draft.",
        approval: returned
          ? { state: "returned", by: who, at, comment: comment || "Returned without a comment." }
          : { state: "none", by: null, at: null, comment: null },
      }));
      next = log(
        next,
        "approval",
        returned ? `Returned to the writer: ${comment || "no comment"}` : "Moved back to draft",
        bidId,
      );
      break;
    }
    case "Submitted":
      need(s, "submit");
      next = mapBid(s, bidId, (b) => ({ ...b, stage: to }));
      next = log(
        next,
        "stage",
        "Simulated submission recorded. Nothing was sent to the buyer.",
        bidId,
      );
      return next;
    default:
      next = mapBid(s, bidId, (b) => ({ ...b, stage: to }));
  }
  return log(next, "stage", `Stage moved from ${v.bid.stage} to ${to}`, bidId);
}
export function recordDecision(s: State, bidId: string, choice: Choice): State {
  need(s, "runAgents");
  const next = mapBid(s, bidId, (b) => ({
    ...b,
    decision: { choice, by: actorOf(s), at: Date.now() },
  }));
  return log(
    remember(next, bidId, (m) => ({ ...m, decision: choice })),
    "agents",
    `Human decision recorded: ${choice}`,
    bidId,
  );
}

/* ----- agents, memory, attacks, downloads ----- */

const EMPTY: Memory = { accepted: [], rejected: [], decision: null };
function remember(s: State, bidId: string, f: (m: Memory) => Memory): State {
  return { ...s, memory: { ...s.memory, [bidId]: f(s.memory[bidId] ?? EMPTY) } };
}
export function saveRun(s: State, run: AgentRun): State {
  need(s, "runAgents");
  return log(
    { ...s, runs: [...s.runs, run].slice(-10) },
    "agents",
    `Agents ran in ${run.mode} with ${run.steps.length} steps and stopped for a human`,
    run.bidId,
  );
}
export function decideSuggestion(s: State, bidId: string, text: string, accept: boolean): State {
  need(s, "editRequirements");
  let next = remember(s, bidId, (m) =>
    accept
      ? { ...m, accepted: [...new Set([...m.accepted, text])] }
      : { ...m, rejected: [...new Set([...m.rejected, text])] },
  );
  next = log(
    next,
    "agents",
    `Suggested requirement ${accept ? "accepted" : "rejected"}: ${text}`,
    bidId,
  );
  return accept
    ? addRequirement(next, bidId, text, levelOf(text) ?? "Optional", categorize(text))
    : next;
}
export function clearMemory(s: State, bidId: string): State {
  need(s, "runAgents");
  const { [bidId]: _gone, ...rest } = s.memory;
  return log({ ...s, memory: rest }, "agents", "Agent memory cleared", bidId);
}
export function logAttack(s: State, text: string, rule: string | null, score: number): State {
  const short = text.length > 80 ? `${text.slice(0, 80)}…` : text;
  return log(
    s,
    "attack",
    rule
      ? `Blocked by rule "${rule}". Score unchanged at ${score}. Text: ${short}`
      : `No known pattern matched. Score unchanged at ${score}. Text: ${short}`,
  );
}
export function logDownload(s: State, bidId: string, label: string): State {
  need(s, "resetData");
  return log(s, "download", `${label} downloaded`, bidId);
}
export function setAi(s: State, patch: Partial<State["ai"]>): State {
  if (patch.enabled !== undefined) need(s, "aiSetting");
  return log(
    { ...s, ai: { ...s.ai, ...patch } },
    "data",
    `AI setting changed: ${JSON.stringify(patch)}`,
  );
}
export function deleteData(s: State): State {
  need(s, "resetData");
  const { backup: _b, ...keep } = s;
  const empty: State = {
    ...s,
    bids: [],
    requirements: [],
    evidence: [],
    links: [],
    sections: [],
    comments: [],
    runs: [],
    memory: {},
    audit: [],
    backup: JSON.stringify(keep),
  };
  return log(empty, "data", "All demo records deleted. A restore copy is kept in this browser.");
}
export function restoreData(s: State): State {
  need(s, "resetData");
  if (!s.backup) return s;
  const old = JSON.parse(s.backup) as Omit<State, "backup">;
  return log({ ...old, role: s.role, backup: null }, "data", "Deleted records restored");
}
