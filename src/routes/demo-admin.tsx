import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Page, linkCls } from "@/components/site/kit";
import { setRole } from "@/lib/actions";
import { seo } from "@/lib/seo";
import { applySaved } from "@/lib/store";

export const Route = createFileRoute("/demo-admin")({
  head: () =>
    seo("Opening the demo as Admin", "Sets the demo Admin role and opens the admin page."),
  component: Go,
});

function Go() {
  const nav = useNavigate();
  useEffect(() => {
    applySaved((s) => setRole(s, "Admin"));
    void nav({ to: "/admin", replace: true });
  }, [nav]);
  return (
    <Page
      label="Demo access"
      title="Opening the demo as Admin…"
      lede="Setting the demo role. This takes a moment."
    >
      <p className="mt-8">
        If nothing happens,{" "}
        <Link to="/admin" className={linkCls}>
          open the admin page
        </Link>
        .
      </p>
    </Page>
  );
}
