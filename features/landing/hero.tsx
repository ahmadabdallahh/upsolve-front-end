"use client";

import { ArrowRight } from "@phosphor-icons/react";
import Link from "next/link";
import { SnapshotCard } from "./snapshot-card";
import type { OpenAuth } from "./types";

export function Hero({ onOpenAuth }: { onOpenAuth: OpenAuth }) {
  return (
    <div className="hero">
      <div className="wrap hero-in">
        <div className="hero-copy">
          <p className="kicker">Built for competitive programmers</p>
          <h1>
            Train <span className="u">Smarter</span>.
            <br />
            Compete Better.
          </h1>
          <p className="lead">
            Understand your Codeforces performance, discover your weaknesses, and make every practice
            session count.
          </p>
          <div className="cta-row">
            <Link className="btn btn-p" href="/signup" onClick={(event) => onOpenAuth("signup", event)}>
              Get Started
              <span className="btn-ico">
                <ArrowRight size={16} weight="light" aria-hidden />
              </span>
            </Link>
            <a className="btn btn-g" href="#v7-features">
              Explore Features
            </a>
          </div>
        </div>
        <div className="hero-side">
          <div className="hero-meta" aria-hidden="true">
            <span>
              Season 04 — <b>Week 12</b>
            </span>
            <span>
              Status — <b>Active</b>
            </span>
          </div>
          <SnapshotCard />
        </div>
      </div>
    </div>
  );
}
