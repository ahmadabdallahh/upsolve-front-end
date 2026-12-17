"use client";

import { useCallback, useRef, useState } from "react";
import { AuthDialog, type AuthMode } from "@/features/auth/components/auth-dialog";
import { useSessionQuery } from "@/features/auth/hooks";
import { LanguageToggle } from "@/components/language-toggle";
import { ThemeToggle } from "@/components/theme-toggle";
import { CtaSection } from "./cta-section";
import { FeaturesSection } from "./features-section";
import { Hero } from "./hero";
import { LandingFooter } from "./landing-footer";
import { LandingHeader } from "./landing-header";
import { Marquee } from "./marquee";
import { StatsSection } from "./stats-section";
import { StepsSection } from "./steps-section";
import type { OpenAuth } from "./types";
import { useLandingMotion } from "./use-landing-motion";

export function LandingPage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [authMode, setAuthMode] = useState<AuthMode | null>(null);
  const { data: user } = useSessionQuery();
  useLandingMotion(rootRef);

  const closeAuth = useCallback(() => setAuthMode(null), []);

  const openAuth = useCallback<OpenAuth>((mode, event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    setAuthMode(mode);
  }, []);

  return (
    <>
      <div id="v7" ref={rootRef}>
        <LandingHeader user={user} onOpenAuth={openAuth} />
        <main id="main-content" tabIndex={-1}>
          <Hero onOpenAuth={openAuth} />
          <Marquee />
          <StatsSection />
          <FeaturesSection />
          <StepsSection />
          <CtaSection onOpenAuth={openAuth} />
        </main>
        <LandingFooter onOpenAuth={openAuth} />
      </div>
      {authMode ? <AuthDialog initialMode={authMode} onClose={closeAuth} /> : null}
      <div className="d7-theme">
        <LanguageToggle />
        <ThemeToggle />
      </div>
    </>
  );
}
