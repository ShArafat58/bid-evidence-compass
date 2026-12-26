import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Page, linkCls } from "@/components/site/kit";
import { setRole } from "@/lib/actions";
import { seo } from "@/lib/seo";
import { applySaved } from "@/lib/store";

export const Route = createFileRoute("/demo-user")({
  head: () => seo("Opening the demo as Writer", "Sets the demo Writer role and opens bid RFP-001."),
  component: Go,
});

function Go() {
  const nav = useNavigate();
  useEffect(() => {
    applySaved((s) => setRole(s, "Writer"));
    void nav({
      to: "/app/bids/$id",
      params: { id: "RFP-001" },
      search: { tab: "matrix" },
      replace: true,
    });
  }, [nav]);
  return (
    <Page
      label="Demo access"
      title="Opening the demo as Writer…"
      lede="Setting the demo role. This takes a moment."
    >
      <p className="mt-8">
        If nothing happens,{" "}
        <Link
          to="/app/bids/$id"
          params={{ id: "RFP-001" }}
          search={{ tab: "matrix" }}
          className={linkCls}
        >
          open bid RFP-001
        </Link>
        .
      </p>
    </Page>
  );
}
