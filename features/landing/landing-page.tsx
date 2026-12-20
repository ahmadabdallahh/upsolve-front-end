"use client";

import { useLocale } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { track } from "@/lib/analytics";
import { AuthDialog, type AuthMode } from "@/features/auth/components/auth-dialog";
import { sessionState, useSessionQuery } from "@/features/auth/hooks";
import { CtaSection } from "./cta-section";
import { CommunityPricingSection } from "./community-pricing-section";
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
  const session = useSessionQuery();
  const sessionPending = sessionState(session) === "pending";
  const authenticated = sessionState(session) === "signedIn";
  const locale = useLocale();
  useLandingMotion(rootRef, locale);

  useEffect(() => {
    track("landing_view");
  }, []);

  const closeAuth = useCallback(() => setAuthMode(null), []);

  const openAuth = useCallback<OpenAuth>((mode, event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0)
      return;
    event.preventDefault();
    setAuthMode(mode);
  }, []);

  return (
    <>
      <div id="v7" ref={rootRef}>
        <LandingHeader user={session.data} sessionPending={sessionPending} onOpenAuth={openAuth} />
        <main id="main-content" tabIndex={-1}>
          <Hero
            onOpenAuth={openAuth}
            authenticated={authenticated}
            sessionPending={sessionPending}
          />
          <Marquee />
          <StatsSection />
          <FeaturesSection />
          <StepsSection />
          <CommunityPricingSection />
          <CtaSection
            onOpenAuth={openAuth}
            authenticated={authenticated}
            sessionPending={sessionPending}
          />
        </main>
        <LandingFooter
          onOpenAuth={openAuth}
          authenticated={authenticated}
          sessionPending={sessionPending}
        />
      </div>
      {authMode ? <AuthDialog initialMode={authMode} onClose={closeAuth} /> : null}
    </>
  );
}
