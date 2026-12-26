import { createFileRoute } from "@tanstack/react-router";
import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { btn, Page } from "@/components/site/kit";
import { seo } from "@/lib/seo";
import promptText from "@/content/prompt.txt?raw";

export const Route = createFileRoute("/prompt")({
  head: () =>
    seo(
      "Build prompt",
      "The full prompt that BidReady was built from, word for word, with a copy button.",
    ),
  component: PromptPage,
});

function PromptPage() {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(promptText);
      setCopied(true);
      toast.success("Prompt copied.");
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.error("Copy was blocked by the browser. Select the text and copy it by hand.");
    }
  };
  return (
    <Page
      label="Build prompt"
      title="The prompt this product was built from"
      lede={`The full text, word for word. ${promptText.split(/\s+/).length.toLocaleString("en")} words.`}
    >
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <button type="button" className={btn("primary")} onClick={() => void copy()}>
          {copied ? (
            <Check className="size-4" aria-hidden />
          ) : (
            <Copy className="size-4" aria-hidden />
          )}
          {copied ? "Copied" : "Copy"}
        </button>
        <span className="text-sm text-muted-foreground" role="status">
          {copied
            ? "The prompt is on your clipboard."
            : "Copies the whole prompt to your clipboard."}
        </span>
      </div>
      <pre
        className="rule-thick mt-6 overflow-x-auto pt-4 font-sans text-base whitespace-pre-wrap"
        tabIndex={0}
        aria-label="Prompt text"
      >
        {promptText}
      </pre>
    </Page>
  );
}
