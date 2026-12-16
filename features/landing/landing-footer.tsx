import Link from "next/link";
import { Logo } from "@/components/logo";
import type { OpenAuth } from "./types";

export function LandingFooter({ onOpenAuth }: { onOpenAuth: OpenAuth }) {
  return (
    <footer id="v7-about">
      <div className="wrap">
        <div className="foot">
          <div>
            <Logo className="brand" />
            <p className="fdesc">
              A training loop for competitive programmers. Connect once, then practice with direction.
            </p>
          </div>
          <div>
            <p className="fh">Product</p>
            <ul>
              <li>
                <a href="#v7-features">Features</a>
              </li>
              <li>
                <a href="#v7-how">How It Works</a>
              </li>
              <li>
                <Link href="/signup" onClick={(event) => onOpenAuth("signup", event)}>
                  Get Started
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <p className="fh">Company</p>
            <ul>
              <li>
                <a href="#v7-about">About</a>
              </li>
              <li>
                <Link href="/login" onClick={(event) => onOpenAuth("login", event)}>
                  Log in
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="fbot">
          <span>&copy; 2026 Upsolve. All rights reserved.</span>
          <span>Design direction 07, Editorial Brutalist.</span>
        </div>
      </div>
    </footer>
  );
}
