import type { Metadata } from "next";
import { AnalyzeWorkspace } from "@/components/AnalyzeWorkspace";
import { ErrorBoundary } from "@/components/ErrorBoundary";

export const metadata: Metadata = {
  title: "Visual Contract Analytics & Counter-Offer Simulator — tekser ai",
  description:
    "Interactive 60fps contract risk breakdown, US state statutory guardrails, and ready-to-send counter-offer scripts.",
};

export default function AnalyzePage() {
  return (
    <ErrorBoundary>
      <AnalyzeWorkspace />
    </ErrorBoundary>
  );
}