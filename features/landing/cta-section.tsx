import { ArrowRight } from "@phosphor-icons/react";
import Link from "next/link";
import type { OpenAuth } from "./types";

export function CtaSection({ onOpenAuth }: { onOpenAuth: OpenAuth }) {
  return (
    <section className="cta" id="v7-cta" data-reveal>
      <div className="cta-shell">
        <div className="wrap cta-core">
          <p className="kicker rv">Final step</p>
          <h2 className="rv">Your next contest starts with better preparation.</h2>
          <p className="rv">Take control of your competitive programming journey.</p>
          <Link className="btn rv" href="/signup" onClick={(event) => onOpenAuth("signup", event)}>
            Start Improving
            <span className="btn-ico">
              <ArrowRight size={16} weight="light" aria-hidden />
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
