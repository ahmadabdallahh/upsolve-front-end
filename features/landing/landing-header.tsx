"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/logo";
import type { User } from "@/lib/api/contracts";
import type { OpenAuth } from "./types";

export function LandingHeader({ user, onOpenAuth }: { user?: User; onOpenAuth: OpenAuth }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.body.classList.add("menu-open");

    const background = Array.from(document.querySelectorAll<HTMLElement>("header, main, footer"));
    const previousInert = background.map((element) => element.inert);
    background.forEach((element) => {
      element.inert = true;
    });

    const focusables = () =>
      Array.from(menuRef.current?.querySelectorAll<HTMLElement>("a[href], button:not([disabled])") ?? []);
    focusables()[0]?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusables();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      document.body.classList.remove("menu-open");
      background.forEach((element, index) => {
        element.inert = previousInert[index];
      });
      document.getElementById("menu-btn")?.focus();
    };
  }, [menuOpen]);

  function handleAuthClick(mode: "login" | "signup", event: React.MouseEvent<HTMLAnchorElement>) {
    setMenuOpen(false);
    onOpenAuth(mode, event);
  }

  return (
    <>
      <header>
        <div className="wrap navbar">
          <Logo className="brand" />
          <nav className="links" aria-label="Primary">
            <a href="#v7">Home</a>
            <a href="#v7-features">Features</a>
            <a href="#v7-how">How It Works</a>
            <a href="#v7-about">About</a>
          </nav>
          <div className="navr">
            {user ? (
              <Link className="btn btn-p btn-s" href="/dashboard">
                Open dashboard
              </Link>
            ) : (
              <>
                <Link className="signin" href="/login" onClick={(event) => handleAuthClick("login", event)}>
                  Log in
                </Link>
                <Link className="btn btn-p btn-s" href="/signup" onClick={(event) => handleAuthClick("signup", event)}>
                  Sign up
                </Link>
              </>
            )}
          </div>
          <button
            className="menu-btn"
            id="menu-btn"
            type="button"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span />
            <span />
          </button>
        </div>
      </header>
      <div
        ref={menuRef}
        className={`mobile-menu${menuOpen ? " is-open" : ""}`}
        id="mobile-menu"
        role="dialog"
        aria-modal="true"
        aria-label="Mobile menu"
      >
        <nav aria-label="Mobile primary">
          <a href="#v7" onClick={() => setMenuOpen(false)}>
            Home
          </a>
          <a href="#v7-features" onClick={() => setMenuOpen(false)}>
            Features
          </a>
          <a href="#v7-how" onClick={() => setMenuOpen(false)}>
            How It Works
          </a>
          <a href="#v7-about" onClick={() => setMenuOpen(false)}>
            About
          </a>
          {user ? (
            <Link className="small" href="/dashboard" onClick={() => setMenuOpen(false)}>
              Open dashboard
            </Link>
          ) : (
            <>
              <Link className="small" href="/login" onClick={(event) => handleAuthClick("login", event)}>
                Log in
              </Link>
              <Link className="small" href="/signup" onClick={(event) => handleAuthClick("signup", event)}>
                Sign up
              </Link>
            </>
          )}
        </nav>
      </div>
    </>
  );
}
