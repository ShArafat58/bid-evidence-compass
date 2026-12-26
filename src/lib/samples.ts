import { COMPANY } from "./seed";
import type { NewEvidence } from "./actions";
import type { Requirement } from "./types";

/** Sample evidence for the "Use sample evidence" button. Synthetic, like all demo data. */
export function sampleEvidence(req: Pick<Requirement, "id" | "text"> | null): NewEvidence {
  const t = req?.text ?? "";
  if (/residency/i.test(t))
    return {
      title: "Data residency plan",
      type: "Plan",
      excerpt:
        "All patient records are stored in a data centre inside Kenya, with encrypted backups at a second in-country site. No record leaves the country without written approval from the health authority.",
      expiryOffset: null,
      confirmed: true,
    };
  if (/insurance/i.test(t))
    return {
      title: "Liability insurance renewal",
      type: "Insurance",
      excerpt:
        "The renewed policy covers professional and public liability up to USD 1,000,000 per claim. Cover runs for twelve months from the renewal date.",
      expiryOffset: 365,
      confirmed: true,
    };
  if (/offline/i.test(t))
    return {
      title: "Offline mode design note",
      type: "Plan",
      excerpt:
        "Clinic staff can enter and read records without a connection, and changes sync when the link returns. Conflicts are resolved by the newest signed entry and logged for review.",
      expiryOffset: null,
      confirmed: true,
    };
  if (!req)
    return {
      title: "Staff security training record",
      type: "Certificate",
      excerpt:
        "All delivery staff completed security awareness training this year. Completion is recorded per person and renewed every twelve months.",
      expiryOffset: 300,
      confirmed: true,
    };
  return {
    title: `Supporting document for ${req.id}`,
    type: "Policy",
    excerpt: `This document sets out how ${COMPANY} meets the requirement. It was reviewed by the requirement owner before upload.`,
    expiryOffset: null,
    confirmed: true,
  };
}
