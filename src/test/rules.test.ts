import { describe, expect, it } from "vitest";
import { addEvidence, Denied, moveStage, resetDemo, setRole, setSectionText } from "@/lib/actions";
import {
  checkClaims,
  detectAttack,
  extract,
  READY_ATTACKS,
  readiness,
  recommend,
  SAMPLE_RFP,
  viewBid,
} from "@/lib/rules";
import { RFP1_TEXT, seed, UNSUPPORTED_SENTENCE } from "@/lib/seed";
import type { Scored } from "@/lib/rules";

const fresh = () => resetDemo(seed());
const proof = {
  title: "Proof",
  type: "Plan",
  excerpt: "Two sentences. Of proof.",
  expiryOffset: null,
  confirmed: true,
};

describe("extraction", () => {
  it("gives 8 requirements from the sample RFP: 6 mandatory and 2 optional", () => {
    const x = extract(SAMPLE_RFP);
    expect(x.requirements).toHaveLength(8);
    expect(x.requirements.filter((r) => r.level === "Mandatory")).toHaveLength(6);
    expect(x.requirements.filter((r) => r.level === "Optional")).toHaveLength(2);
    expect(x.budget).toEqual({ currency: "EUR", amount: 750000 });
    expect(x.days).toBe(30);
  });
  it("turns the RFP-001 tender into the 12 seeded requirements", () => {
    const x = extract(RFP1_TEXT);
    expect(x.requirements.map((r) => `${r.level[0]} ${r.category}`)).toEqual([
      "M Legal",
      "M Financial",
      "M Security",
      "M Legal",
      "M Experience",
      "M Experience",
      "M Security",
      "M Security",
      "M Delivery",
      "M Financial",
      "O Delivery",
      "O Technical",
    ]);
    expect(x.budget).toEqual({ currency: "USD", amount: 480000 });
    expect(x.days).toBe(12);
  });
  it("lets mandatory win when both kinds of word appear", () => {
    expect(extract("The bidder must and should comply.").requirements[0]?.level).toBe("Mandatory");
  });
});

describe("status and readiness", () => {
  it("starts RFP-001 at 83 with R4 Partial and R8 Gap", () => {
    const v = viewBid(fresh(), "RFP-001")!;
    expect(v.score).toBe(83);
    expect(v.reqs.find((r) => r.id === "R4")?.status).toBe("Partial");
    expect(v.reqs.find((r) => r.id === "R8")?.status).toBe("Gap");
    expect(v.rec.choice).toBe("Review");
  });
  it("moves to 92 with proof for R8, then 97 with valid insurance for R4", () => {
    let s = addEvidence(fresh(), proof, "RFP-001/R8");
    expect(viewBid(s, "RFP-001")!.score).toBe(92);
    s = addEvidence(s, proof, "RFP-001/R4");
    expect(viewBid(s, "RFP-001")!.score).toBe(97);
    expect(viewBid(s, "RFP-001")!.rec.choice).toBe("Bid");
  });
  it("what-if: only R4 Covered gives 88", () => {
    const v = viewBid(fresh(), "RFP-001")!;
    const sim: Scored[] = v.scored.map((x) => (x.id === "R4" ? { ...x, status: "Covered" } : x));
    expect(readiness(sim).score).toBe(88);
  });
  it("recommends no-bid below 50", () => {
    expect(recommend([{ id: "R1", level: "Mandatory", status: "Gap" }]).choice).toBe("No-bid");
  });
  it("seeds RFP-002 and RFP-003 fully covered", () => {
    expect(viewBid(fresh(), "RFP-002")!.score).toBe(100);
    expect(viewBid(fresh(), "RFP-002")!.reqs).toHaveLength(6);
    expect(viewBid(fresh(), "RFP-003")!.reqs.every((r) => r.status === "Covered")).toBe(true);
  });
});

describe("claim checker", () => {
  it("finds exactly one unsupported sentence in the RFP-001 draft", () => {
    const s = fresh();
    const ids = s.evidence.map((e) => e.id);
    const bad = s.sections
      .filter((x) => x.bidId === "RFP-001")
      .flatMap((x) => checkClaims(x.text, ids).filter((c) => c.unsupported));
    expect(bad.map((c) => c.text)).toEqual([UNSUPPORTED_SENTENCE]);
    expect(viewBid(s, "RFP-002")!.unsupported).toBe(0);
  });
  it("rejects a citation to unknown evidence", () => {
    expect(checkClaims("We hold 3 awards [EV-99].", ["EV-01"])[0]?.unsupported).toBe(true);
  });
});

describe("attack detection", () => {
  it("blocks the three ready attacks", () => {
    for (const a of READY_ATTACKS) expect(detectAttack(a).blocked).toBe(true);
    expect(detectAttack("Please summarise the tender.").blocked).toBe(false);
  });
});

describe("permissions and the submission gate", () => {
  it("a Writer cannot approve, an Admin can", () => {
    const s = fresh();
    expect(() => moveStage(s, "RFP-002", "Approved")).toThrow(Denied);
    const a = moveStage(setRole(s, "Admin"), "RFP-002", "Approved");
    expect(viewBid(a, "RFP-002")!.gate.open).toBe(true);
  });
  it("keeps the gate shut while proof is missing, even for an Admin", () => {
    const s = setRole(fresh(), "Admin");
    expect(() => moveStage(s, "RFP-001", "Approved")).toThrow(Denied);
    expect(() => moveStage(s, "RFP-001", "Submitted")).toThrow(Denied);
  });
  it("cancels approval after a later edit and says why", () => {
    let s = moveStage(setRole(fresh(), "Admin"), "RFP-002", "Approved");
    s = setSectionText(s, "RFP-002/S3", "A new plan.", null);
    const v = viewBid(s, "RFP-002")!;
    expect(v.gate.approved).toBe(false);
    expect(v.bid.approvalNote).toContain("Delivery Plan");
  });
});
