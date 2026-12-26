import { createFileRoute, Link } from "@tanstack/react-router";
import { btn, Page } from "@/components/site/kit";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/login")({
  head: () =>
    seo(
      "Log in for demo",
      "One click to open BidReady as a demo Writer or a demo Admin. No account, password or email.",
    ),
  component: () => (
    <Page
      label="Demo access"
      title="Log in for demo"
      lede="There are no real accounts here: no password, no email. Pick a demo role with one click. You can switch role at any time in the header."
    >
      <div className="mt-10 grid gap-8 md:grid-cols-2">
        <div className="rule-thick pt-4">
          <h2 className="text-2xl">Writer</h2>
          <p className="mt-2">
            Tomas Silva. Extracts requirements, attaches evidence, edits the draft and requests
            approval. Cannot approve.
          </p>
          <Link to="/demo-user" className={`${btn("primary")} mt-4`}>
            Log in as demo Writer
          </Link>
          <p className="mt-2 text-sm text-muted-foreground">Opens bid RFP-001.</p>
        </div>
        <div className="rule-thick pt-4">
          <h2 className="text-2xl">Admin</h2>
          <p className="mt-2">
            Nadia Rahman. Does everything a Writer does, and approves or returns bids and controls
            the AI setting.
          </p>
          <Link to="/demo-admin" className={`${btn("ink")} mt-4`}>
            Log in as demo Admin
          </Link>
          <p className="mt-2 text-sm text-muted-foreground">Opens the admin page.</p>
        </div>
      </div>
      <p className="mt-10 max-w-2xl text-muted-foreground">
        Demo roles are a simulation, not real authentication. Anyone who opens this site gets the
        Writer role automatically and their own private copy of the synthetic data, saved in their
        browser.
      </p>
    </Page>
  ),
});
