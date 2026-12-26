import { createFileRoute, Link } from "@tanstack/react-router";
import { Deck, Points, type Slide } from "@/components/site/Deck";
import { btn, ProofLine } from "@/components/site/kit";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/presentation")({
  head: () =>
    seo(
      "Presentation",
      "BidReady in seven slides: problem, insight, product, workflow, agents, trust and next steps.",
    ),
  component: () => <Deck name="BidReady presentation" slides={SLIDES} />,
});

const SLIDES: Slide[] = [
  {
    label: "Problem",
    title: "Bids are lost on paperwork, not on merit.",
    body: (
      <Points
        items={[
          "A tender lists many requirements. One missed item can disqualify the whole bid.",
          "Proof lives in folders and inboxes. Certificates expire without anyone noticing.",
          "Drafts make claims that nobody can back up when the evaluator asks.",
        ]}
      />
    ),
  },
  {
    label: "Insight",
    title: "A bid is only as strong as its proof.",
    body: (
      <>
        <p>
          So start from the proof. Link every requirement to evidence before writing a word, and let
          the gaps decide what to do first.
        </p>
        <ProofLine status="Covered" labels className="mt-8 max-w-md" />
      </>
    ),
  },
  {
    label: "Product",
    title: "BidReady: win the bid you can prove.",
    body: (
      <Points
        items={[
          "Reads the document and extracts each requirement with its source sentence.",
          "Shows Covered, Partial or Gap, calculated from accepted evidence.",
          "Scores readiness and names the three actions worth the most points.",
          "Keeps submission locked until proof is complete and an Admin approves.",
        ]}
      />
    ),
  },
  {
    label: "Workflow",
    title: "Read. Match. Score. Draft. Check. Approve. Submit.",
    body: (
      <>
        <p>
          Seven steps, each with one job for the person and one for the system. In the sample bid,
          one proof moves readiness from 83 to 92, and a renewed insurance certificate takes it to
          97.
        </p>
        <Link to="/docs" className={`${btn("line")} mt-6`}>
          See the clickable flowchart
        </Link>
      </>
    ),
  },
  {
    label: "Agents",
    title: "Three agents prepare. One person decides.",
    body: (
      <Points
        items={[
          "Requirement Scout finds risks and implied requirements.",
          "Proposal Writer drafts five sections from accepted evidence only, with a citation on every factual sentence.",
          "Red-Team Reviewer lists weaknesses and fixes. It never edits.",
          "The Orchestrator stops with “Human decision needed”.",
        ]}
      />
    ),
  },
  {
    label: "Trust",
    title: "Built so the AI cannot flatter you.",
    body: (
      <Points
        items={[
          "Status and score are calculated by code. Text cannot change them.",
          "Known prompt attacks are detected, blocked and logged.",
          "Rules mode is the default and needs no network. AI mode asks for consent first.",
          "Only an Admin can approve, and any later edit cancels the approval.",
        ]}
      />
    ),
  },
  {
    label: "Next steps",
    title: "Try it in a minute.",
    body: (
      <>
        <p>
          Run the tour, then test the ten numbered claims yourself. Planned next: PDF import, real
          accounts with a shared team workspace, and evidence file uploads.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/tour" className={btn("primary")}>
            Start the 60-second tour
          </Link>
          <Link to="/features" className={btn("line")}>
            Test the 10 claims
          </Link>
        </div>
      </>
    ),
  },
];
