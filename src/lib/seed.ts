// Synthetic demo data. Every buyer, document and person is fictional. Dates are day offsets from the first visit.
import { extract } from "./rules";
import {
  SECTION_TITLES,
  type Bid,
  type Evidence,
  type Link,
  type Requirement,
  type Section,
  type State,
} from "./types";

export const VERSION = 3;
export const COMPANY = "Meghna Digital Ltd";

export const RFP1_TEXT =
  "Digital Health Records Rollout. Lakeshore Health Authority invites tenders to roll out electronic health records across its clinics. The total budget is USD 480,000. Tenders close in 12 days. The bidder must be a legally registered company. The bidder must submit three years of audited accounts. The bidder must hold a valid ISO 27001 certificate. The bidder must hold liability insurance of USD 1,000,000. The bidder must show two similar projects. The bidder must name a qualified project manager. The bidder must encrypt records in transit and at rest. The bidder must provide a data residency plan. The bidder shall provide a work plan with milestones. The bidder must give a fixed price in USD. The bidder should offer training in local languages. The system should support offline work.";
const RFP2_TEXT =
  "Youth Digital Skills Grant. Northbridge Foundation invites applications to teach digital skills to young people. The grant is GBP 120,000. Applications close in 21 days. The applicant must be a legally registered organisation. The applicant must submit audited accounts. The applicant must show experience from two completed projects. The applicant must name a qualified project manager. The applicant shall provide a delivery plan with milestones. The applicant must provide a safeguarding and privacy policy.";
const RFP3_TEXT =
  "Municipal Service Portal. Rupsha City Office invites tenders for an online portal for citizen services. The budget is BDT 18,500,000. The bidder must be a legally registered company. The bidder must submit audited accounts. The bidder must show experience with two similar projects. The bidder must name a qualified project manager. The bidder shall provide a work plan with milestones.";

const ev = (
  n: number,
  title: string,
  type: string,
  excerpt: string,
  expiryOffset: number | null = null,
): Evidence => ({
  id: `EV-${String(n).padStart(2, "0")}`,
  title,
  type,
  excerpt,
  expiryOffset,
  review: "approved",
});
const EVIDENCE: Evidence[] = [
  ev(
    1,
    "Company registration",
    "Registration",
    "Meghna Digital Ltd is registered as a private limited company under certificate number C-104552. The registration is active and in good standing.",
  ),
  ev(
    2,
    "Audited accounts",
    "Financial",
    "Independent auditors gave an unqualified opinion on the accounts for the last three financial years. The audited statements show positive net assets in each year.",
  ),
  ev(
    3,
    "ISO 27001 certificate",
    "Certificate",
    "The information security management system is certified to ISO 27001 for software development and hosting. The certificate is current and the next surveillance audit is booked.",
    210,
  ),
  ev(
    4,
    "Liability insurance",
    "Insurance",
    "The policy covers professional and public liability up to USD 1,000,000 per claim. The cover period has ended and a renewal certificate has not been uploaded.",
    -9,
  ),
  ev(
    5,
    "Two clinic case studies",
    "Case study",
    "Meghna Digital delivered electronic record systems for two clinic networks, covering 31 sites in total. Both projects went live on schedule and passed the client acceptance tests.",
  ),
  ev(
    6,
    "Project manager CV",
    "CV",
    "The named project manager holds a PRINCE2 Practitioner certificate and has eleven years of delivery experience. She has led four health information projects from contract to handover.",
  ),
  ev(
    7,
    "Encryption standard",
    "Policy",
    "Records are encrypted in transit with TLS 1.3 and at rest with AES-256. Encryption keys are rotated every 90 days and stored in a managed key service.",
  ),
  ev(
    8,
    "Delivery plan",
    "Plan",
    "The work plan sets six milestones over nine months, including a pilot of offline record entry at two clinics. Each milestone has an owner, an acceptance test and a payment trigger.",
  ),
  ev(
    9,
    "Fixed price schedule",
    "Pricing",
    "The price is fixed in USD for the full scope and includes licences, hosting and first-year maintenance. No price change applies unless the buyer changes the scope in writing.",
  ),
  ev(
    10,
    "Language training plan",
    "Plan",
    "Training is delivered in English and Swahili by local facilitators, with printed guides for each clinic role. Each clinic receives two on-site sessions and one follow-up visit.",
  ),
  ev(
    11,
    "Safeguards and privacy policy",
    "Policy",
    "The policy sets rules for safeguarding children and vulnerable adults and for handling personal data. All staff sign it each year and complete safeguarding training.",
  ),
];

function reqs(bidId: string, text: string, owners: string[]): Requirement[] {
  return extract(text).requirements.map((r, i) => ({
    ...r,
    key: `${bidId}/${r.id}`,
    bidId,
    ownerId: owners[i % owners.length] ?? "m2",
  }));
}
function links(bidId: string, map: Record<string, number>): Link[] {
  return Object.entries(map).map(([r, n]) => ({
    id: `L-${bidId}-${r}`,
    reqKey: `${bidId}/${r}`,
    evidenceId: `EV-${String(n).padStart(2, "0")}`,
    accepted: true,
  }));
}
function sections(
  bidId: string,
  texts: string[],
  status: Section["status"],
  assignees: string[],
): Section[] {
  return SECTION_TITLES.map((title, i) => ({
    id: `${bidId}/S${i + 1}`,
    bidId,
    title,
    text: texts[i] ?? "",
    assigneeId: assignees[i % assignees.length] ?? "m2",
    status,
  }));
}
const bid = (b: Omit<Bid, "approvalNote" | "decision">): Bid => ({
  ...b,
  approvalNote: null,
  decision: null,
});

export const UNSUPPORTED_SENTENCE = "We will cut clinic waiting time by 40%.";

/** A fresh copy of the seed. Pure, so it is safe on the server and in the tour. */
export function seed(): State {
  return {
    v: VERSION,
    firstVisit: null,
    role: "Writer",
    members: [
      { id: "m1", name: "Nadia Rahman", role: "Admin" },
      { id: "m2", name: "Tomas Silva", role: "Writer" },
      { id: "m3", name: "Amina Otieno", role: "Writer" },
    ],
    bids: [
      bid({
        id: "RFP-001",
        title: "Digital Health Records Rollout",
        buyer: "Lakeshore Health Authority",
        country: "Kenya",
        currency: "USD",
        amount: 480_000,
        dueOffset: 12,
        tz: "Africa/Nairobi",
        stage: "Draft",
        rfpText: RFP1_TEXT,
        approval: { state: "none", by: null, at: null, comment: null },
      }),
      bid({
        id: "RFP-002",
        title: "Youth Digital Skills Grant",
        buyer: "Northbridge Foundation",
        country: "United Kingdom",
        currency: "GBP",
        amount: 120_000,
        dueOffset: 21,
        tz: "Europe/London",
        stage: "In review",
        rfpText: RFP2_TEXT,
        approval: { state: "requested", by: "Tomas Silva", at: null, comment: null },
      }),
      bid({
        id: "RFP-003",
        title: "Municipal Service Portal",
        buyer: "Rupsha City Office",
        country: "Bangladesh",
        currency: "BDT",
        amount: 18_500_000,
        dueOffset: -15,
        tz: "Asia/Dhaka",
        stage: "Won",
        rfpText: RFP3_TEXT,
        approval: { state: "approved", by: "Nadia Rahman", at: null, comment: null },
      }),
    ],
    requirements: [
      ...reqs("RFP-001", RFP1_TEXT, ["m2", "m3", "m1"]),
      ...reqs("RFP-002", RFP2_TEXT, ["m3", "m2"]),
      ...reqs("RFP-003", RFP3_TEXT, ["m2"]),
    ],
    evidence: EVIDENCE.map((e) => ({ ...e })),
    links: [
      ...links("RFP-001", {
        R1: 1,
        R2: 2,
        R3: 3,
        R4: 4,
        R5: 5,
        R6: 6,
        R7: 7,
        R9: 8,
        R10: 9,
        R11: 10,
      }),
      ...links("RFP-002", { R1: 1, R2: 2, R3: 5, R4: 6, R5: 8, R6: 11 }),
      ...links("RFP-003", { R1: 1, R2: 2, R3: 5, R4: 6, R5: 8 }),
    ],
    sections: [
      ...sections(
        "RFP-001",
        [
          `Meghna Digital Ltd proposes a phased rollout of electronic health records for Lakeshore Health Authority. We are a registered company with audited accounts for the last three financial years [EV-01] [EV-02]. Our team has delivered record systems for two clinic networks [EV-05]. ${UNSUPPORTED_SENTENCE}`,
          "Patient records are encrypted in transit with TLS 1.3 and at rest with AES-256 [EV-07]. Our information security management system is certified to ISO 27001 [EV-03]. The design gives clinic staff one shared record at every site.",
          "The rollout follows a work plan with six milestones over nine months [EV-08]. Training is delivered in English and Swahili by local facilitators [EV-10]. The price is fixed in USD for the full scope [EV-09].",
          "We delivered record systems for two clinic networks, covering 31 sites in total [EV-05]. The named project manager holds a PRINCE2 Practitioner certificate and has led four health information projects [EV-06].",
          "The company is registered and in good standing [EV-01]. Audited accounts for three financial years are attached [EV-02]. Liability insurance is being renewed and the new certificate is to be added before submission [EV-04]. The data residency plan is still in preparation.",
        ],
        "Writing",
        ["m2", "m3", "m2", "m3", "m1"],
      ),
      ...sections(
        "RFP-002",
        [
          "Meghna Digital Ltd proposes a digital skills programme for young people with Northbridge Foundation. We are a registered organisation with audited accounts [EV-01] [EV-02].",
          "The programme is taught in small groups with practical exercises. Personal data of learners is handled under our safeguarding and privacy policy [EV-11].",
          "Delivery follows a plan with named milestones, owners and acceptance tests [EV-08].",
          "Our team has completed two projects of comparable size [EV-05]. The named project manager is qualified and experienced [EV-06].",
          "Safeguarding rules apply to all staff and are signed each year [EV-11]. Audited accounts are attached [EV-02].",
        ],
        "Done",
        ["m2", "m3"],
      ),
      ...sections(
        "RFP-003",
        [
          "Meghna Digital Ltd proposes an online portal for citizen services for Rupsha City Office. We are a registered company with audited accounts [EV-01] [EV-02].",
          "The portal is built on the same delivery method described in our work plan [EV-08].",
          "The work plan sets milestones with owners and acceptance tests [EV-08].",
          "Our team has delivered two comparable systems [EV-05]. The named project manager is qualified and experienced [EV-06].",
          "Registration and audited accounts are attached [EV-01] [EV-02].",
        ],
        "Done",
        ["m2"],
      ),
    ],
    comments: [
      {
        id: "C-1",
        sectionId: "RFP-001/S1",
        authorId: "m3",
        text: "Where does the 40% figure come from? I cannot find proof for it.",
        resolved: false,
        at: 0,
      },
    ],
    runs: [],
    audit: [],
    memory: {},
    ai: { enabled: true, consent: false },
    backup: null,
  };
}
