export type Role = "Writer" | "Admin";
export type Level = "Mandatory" | "Optional";
export type Status = "Covered" | "Partial" | "Gap";
export type Stage = "Draft" | "In review" | "Approved" | "Submitted" | "Won" | "Lost";
export type Choice = "Bid" | "Review" | "No-bid";
export type Mode = "Rules mode" | "AI";
export const CATEGORIES = [
  "Legal",
  "Financial",
  "Technical",
  "Security",
  "Delivery",
  "Experience",
  "Safeguards",
] as const;
export type Category = (typeof CATEGORIES)[number];
export const STAGES: Stage[] = ["Draft", "In review", "Approved", "Submitted", "Won", "Lost"];
export const CURRENCIES = ["USD", "EUR", "GBP", "BDT", "KES"] as const;
export const SECTION_TITLES = [
  "Executive Summary",
  "Technical Approach",
  "Delivery Plan",
  "Experience and Team",
  "Compliance and Risk",
] as const;
export const SECTION_STATUSES = ["To do", "Writing", "In review", "Done"] as const;
export type SectionStatus = (typeof SECTION_STATUSES)[number];
export const EVIDENCE_TYPES = [
  "Registration",
  "Financial",
  "Certificate",
  "Insurance",
  "Case study",
  "CV",
  "Policy",
  "Plan",
  "Pricing",
] as const;

export interface Approval {
  state: "none" | "requested" | "approved" | "returned";
  by: string | null;
  at: number | null;
  comment: string | null;
}
export interface Bid {
  id: string;
  title: string;
  buyer: string;
  country: string;
  currency: string;
  amount: number | null;
  /** days from the first visit; negative means closed */
  dueOffset: number;
  tz: string;
  stage: Stage;
  rfpText: string;
  approval: Approval;
  /** why approval was cancelled, shown until the next request */
  approvalNote: string | null;
  decision: { choice: Choice; by: string; at: number } | null;
}
export interface Requirement {
  /** unique across bids, for example RFP-001/R4 */
  key: string;
  bidId: string;
  id: string;
  text: string;
  level: Level;
  category: Category;
  ownerId: string;
  /** exact sentence in the source document, empty when added by hand */
  source: string;
}
export interface Evidence {
  id: string;
  title: string;
  type: string;
  excerpt: string;
  /** days from the first visit, null when it never expires */
  expiryOffset: number | null;
  review: "approved" | "needs review";
}
export interface Link {
  id: string;
  reqKey: string;
  evidenceId: string;
  accepted: boolean;
}
export interface Section {
  id: string;
  bidId: string;
  title: string;
  text: string;
  assigneeId: string;
  status: SectionStatus;
}
export interface Comment {
  id: string;
  sectionId: string;
  authorId: string;
  text: string;
  resolved: boolean;
  at: number;
}
export interface Member {
  id: string;
  name: string;
  role: Role;
}
export interface AgentSource {
  label: string;
  quote: string;
}
export interface AgentStep {
  id: string;
  agent: "Orchestrator" | "Requirement Scout" | "Proposal Writer" | "Red-Team Reviewer";
  mode: Mode;
  read: string;
  found: string;
  why: string;
  confidence: number;
  source: AgentSource | null;
  /** implied requirement the user can accept or reject */
  suggestion: string | null;
  /** five sections the user can adopt */
  draft: { title: string; text: string }[] | null;
  severity: "High" | "Medium" | "Low" | null;
  /** Proof Line state to draw beside the step */
  line: Status | null;
  stop: boolean;
}
export interface AgentRun {
  id: string;
  bidId: string;
  at: number;
  mode: Mode;
  steps: AgentStep[];
}
export interface AuditEvent {
  id: string;
  at: number;
  actor: string;
  role: Role;
  type:
    | "extraction"
    | "evidence"
    | "link"
    | "draft"
    | "attack"
    | "approval"
    | "stage"
    | "download"
    | "role"
    | "reset"
    | "agents"
    | "data";
  detail: string;
  bidId: string | null;
}
export interface Memory {
  accepted: string[];
  rejected: string[];
  decision: string | null;
}
export interface State {
  v: number;
  /** local midnight of the first visit, null until the browser loads */
  firstVisit: number | null;
  role: Role;
  bids: Bid[];
  requirements: Requirement[];
  evidence: Evidence[];
  links: Link[];
  sections: Section[];
  comments: Comment[];
  members: Member[];
  runs: AgentRun[];
  audit: AuditEvent[];
  memory: Record<string, Memory>;
  ai: { enabled: boolean; consent: boolean };
  /** serialised copy kept after "Delete my data" so it can be restored */
  backup: string | null;
}
