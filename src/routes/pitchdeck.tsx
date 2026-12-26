import { createFileRoute, Link } from "@tanstack/react-router";
import { Deck, Points, type Slide } from "@/components/site/Deck";
import { btn } from "@/components/site/kit";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/pitchdeck")({
  head: () =>
    seo(
      "Pitch deck",
      "BidReady pitch in eight slides: problem, customer, solution, why now, difference, business model, roadmap and ask.",
    ),
  component: () => <Deck name="BidReady pitch deck" slides={SLIDES} />,
});

const Assumption = ({ children }: { children: string }) => (
  <p className="mt-6 inline-block bg-highlight px-2 text-base font-medium">
    Assumption, not a result: {children}
  </p>
);

const SLIDES: Slide[] = [
  {
    label: "Problem",
    title: "Small teams lose bids they could have won.",
    body: (
      <Points
        items={[
          "Requirements are buried in long documents and tracked by hand.",
          "Proof expires or goes missing, and nobody sees it until the bid is rejected.",
          "Writing tools produce confident text with nothing behind it.",
        ]}
      />
    ),
  },
  {
    label: "Customer",
    title: "Teams that bid without a bid department.",
    body: (
      <>
        <p>
          Small companies, NGOs and consultancies in any country. One person usually runs the bid
          next to their normal job.
        </p>
        <p className="mt-4 text-muted-foreground">
          Our example is fictional: Nadia, who runs an 18-person company in Dhaka and is bidding for
          a USD 480,000 tender in Kenya with twelve days left.
        </p>
      </>
    ),
  },
  {
    label: "Solution",
    title: "Proof first. Writing second.",
    body: (
      <Points
        items={[
          "Every requirement links to evidence.",
          "Every factual sentence in the proposal needs a citation.",
          "Submission stays locked until proof is complete and a person approves.",
        ]}
      />
    ),
  },
  {
    label: "Why now",
    title: "AI made writing cheap. It did not make it true.",
    body: (
      <>
        <p>
          Anyone can generate a fluent proposal. Buyers still disqualify on missing certificates and
          unsupported claims. The scarce thing is proof, and the tooling for proof has not kept up.
        </p>
        <p className="mt-4 text-muted-foreground">
          This is our reading of the situation. We quote no market figures because we have none we
          can stand behind.
        </p>
      </>
    ),
  },
  {
    label: "Difference",
    title: "The AI is not the judge.",
    body: (
      <Points
        items={[
          "Extraction, status, score and the submission gate are deterministic code.",
          "Agents show their sources and stop for a human decision.",
          "The product invites you to attack it, and logs the attempt.",
          "It works with AI switched off.",
        ]}
      />
    ),
  },
  {
    label: "Business model",
    title: "A subscription per workspace.",
    body: (
      <>
        <Points
          items={[
            "Free: one active bid, Rules mode, browser storage.",
            "Team: unlimited bids, shared workspace and roles. USD 49 per month.",
            "Organisation: audit export, single sign-on and support. Priced per agreement.",
          ]}
        />
        <Assumption>
          these plans and prices are proposals to test. Nothing is on sale yet and there is no
          revenue.
        </Assumption>
      </>
    ),
  },
  {
    label: "Roadmap",
    title: "From demo to daily tool.",
    body: (
      <>
        <Points
          items={[
            "Next: real accounts and a shared team workspace with server storage.",
            "Then: PDF and Word import, and evidence file uploads with expiry reminders.",
            "Later: buyer portal formats and reusable answer libraries.",
          ]}
        />
        <Assumption>order and timing are a forecast and may change after user tests.</Assumption>
      </>
    ),
  },
  {
    label: "Ask",
    title: "Test it. Then tell us where it breaks.",
    body: (
      <>
        <p>
          We are looking for ten teams that bid regularly to run one real tender through BidReady,
          and for feedback on the ten claims we publish.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/features" className={btn("primary")}>
            Test the 10 claims
          </Link>
          <Link to="/tour" className={btn("line")}>
            Start the 60-second tour
          </Link>
        </div>
      </>
    ),
  },
];
