"use client";

import { Component, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { ErrorState } from "@/components/ui/state-panel";

class Boundary extends Component<
  { children: ReactNode; fallback: (reset: () => void) => ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  reset = () => {
    this.setState({ failed: false });
  };
  render() {
    return this.state.failed ? this.props.fallback(this.reset) : this.props.children;
  }
}

export function ChartBoundary({ children }: { children: ReactNode }) {
  const t = useTranslations("Report.chartBoundary");
  return (
    <Boundary
      fallback={(reset) => (
        <ErrorState
          headingLevel={3}
          title={t("title")}
          description={t("description")}
          onRetry={reset}
          retryLabel={t("retry")}
        />
      )}
    >
      {children}
    </Boundary>
  );
}
