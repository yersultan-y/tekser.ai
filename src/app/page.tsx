import { ErrorBoundary } from "@/components/ErrorBoundary";
import { TekserWorkspace } from "@/components/TekserWorkspace";

export default function HomePage() {
  return (
    <ErrorBoundary>
      <TekserWorkspace />
    </ErrorBoundary>
  );
}