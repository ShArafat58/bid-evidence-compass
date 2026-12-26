import { expiryLabel, inZone, dueDate, money, todayOf, type BidView } from "./rules";
import { COMPANY } from "./seed";
import type { State } from "./types";

const esc = (t: string) =>
  t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c);

/** A formatted HTML package built from current data: proposal, compliance matrix and evidence index. */
export function buildPackage(s: State, v: BidView): { name: string; label: string; html: string } {
  const label = v.gate.approved ? "Proposal package" : "Draft package";
  const today = todayOf(s);
  const used = [...new Set(v.reqs.flatMap((r) => r.evidence.map((e) => e.item.id)))];
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(label)}: ${esc(v.bid.id)} ${esc(v.bid.title)}</title>
<style>body{font:16px/1.55 Archivo,Arial,sans-serif;color:#2B2B2B;background:#F2F0EB;max-width:860px;margin:40px auto;padding:0 20px}h1{font-size:48px;line-height:.95;margin:8px 0}h2{border-top:4px solid #2B2B2B;padding-top:12px;margin-top:40px}table{border-collapse:collapse;width:100%;background:#FBFAF7}th,td{border:1px solid #ACA49C;padding:8px;text-align:left;vertical-align:top}.tag{font-style:italic;font-family:Georgia,serif;color:#625B54}.id{font-family:ui-monospace,Menlo,monospace}.banner{background:#F7DDA6;border:1px solid #2B2B2B;padding:8px 12px}</style></head><body>
<p class="tag">${esc(label)} · ${esc(COMPANY)} · synthetic demo data</p>
<h1>${esc(v.bid.title)}</h1>
<p>${esc(v.bid.id)} · ${esc(v.bid.buyer)}, ${esc(v.bid.country)} · ${esc(money(v.bid.amount, v.bid.currency))} · Deadline ${esc(inZone(dueDate(s, v.bid.dueOffset), v.bid.tz))}</p>
<p class="banner">${v.gate.approved ? `Approved by ${esc(v.bid.approval.by ?? "an Admin")}.` : "DRAFT PACKAGE. Not approved. Do not submit."} Readiness ${v.score}. Unsupported claims: ${v.unsupported}. Generated ${esc(new Date().toISOString())}.</p>
<h2>Proposal</h2>
${v.sections.map((x) => `<h3>${esc(x.title)}</h3><p>${esc(x.text) || "<em>No text yet.</em>"}</p>`).join("\n")}
<h2>Compliance matrix</h2>
<table><thead><tr><th>ID</th><th>Requirement</th><th>Level</th><th>Category</th><th>Status</th><th>Evidence</th></tr></thead><tbody>
${v.reqs.map((r) => `<tr><td class="id">${esc(r.id)}</td><td>${esc(r.text)}</td><td>${r.level}</td><td>${r.category}</td><td>${r.status}</td><td class="id">${esc(r.evidence.map((e) => e.item.id).join(", ") || "None")}</td></tr>`).join("\n")}
</tbody></table>
<h2>Evidence index</h2>
<table><thead><tr><th>ID</th><th>Title</th><th>Type</th><th>Validity</th><th>Excerpt</th></tr></thead><tbody>
${s.evidence
  .filter((e) => used.includes(e.id))
  .map(
    (e) =>
      `<tr><td class="id">${esc(e.id)}</td><td>${esc(e.title)}</td><td>${esc(e.type)}</td><td>${esc(expiryLabel(e, today))}</td><td>${esc(e.excerpt)}</td></tr>`,
  )
  .join("\n")}
</tbody></table>
</body></html>`;
  return { name: `${v.bid.id}-${label.toLowerCase().replace(/ /g, "-")}.html`, label, html };
}
export function downloadText(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
