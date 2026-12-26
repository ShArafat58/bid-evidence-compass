import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect } from "react";
import { btn, Page } from "@/components/site/kit";
import { setRole } from "@/lib/actions";
import { seo } from "@/lib/seo";
import { applySaved } from "@/lib/store";

export const Route = createFileRoute("/logout")({
  head: () => seo("Demo ended", "The demo session has ended. Start again as a Writer or an Admin."),
  component: Logout,
});

function Logout() {
  useEffect(() => {
    applySaved((s) => setRole(s, "Writer"));
  }, []);
  return (
    <Page
      label="Demo access"
      title="The demo has ended."
      lede="Your role is back to the default Writer. Your saved demo data is still in this browser; nothing was sent anywhere when you logged out."
    >
      <div className="mt-8 flex flex-wrap gap-3">
        <Link to="/login" className={btn("primary")}>
          Start again
        </Link>
        <Link to="/" className={btn("line")}>
          Back to the home page
        </Link>
        <Link to="/data" className={btn("quiet")}>
          Delete or reset my demo data
        </Link>
      </div>
    </Page>
  );
}
