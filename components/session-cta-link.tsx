"use client";

import Link from "next/link";
import { QueryClientContext } from "@tanstack/react-query";
import { useContext } from "react";
import { SessionCtaPending } from "@/components/session-cta-pending";
import { buttonStyles, type ButtonVariant } from "@/components/ui/button-styles";
import { sessionState, useSessionQuery } from "@/features/auth/hooks";

interface SessionCtaLinkProps {
  guestLabel: string;
  signedInLabel: string;
  guestHref?: string;
  signedInHref?: string;
  variant?: ButtonVariant;
  className?: string;
}

function CtaLink({
  href,
  variant,
  className,
  children,
}: {
  href: string;
  variant?: ButtonVariant;
  className?: string;
  children: string;
}) {
  return (
    <Link href={href} className={buttonStyles({ variant, className })}>
      {children}
    </Link>
  );
}

function SessionCtaLinkQuery({
  guestLabel,
  signedInLabel,
  guestHref = "/signup",
  signedInHref = "/dashboard",
  variant,
  className,
}: SessionCtaLinkProps) {
  const session = useSessionQuery();
  const state = sessionState(session);
  if (state === "pending") return <SessionCtaPending className={className} />;
  const signedIn = state === "signedIn";
  return (
    <CtaLink href={signedIn ? signedInHref : guestHref} variant={variant} className={className}>
      {signedIn ? signedInLabel : guestLabel}
    </CtaLink>
  );
}

export function SessionCtaLink(props: SessionCtaLinkProps) {
  const queryClient = useContext(QueryClientContext);
  if (!queryClient) {
    return (
      <CtaLink
        href={props.guestHref ?? "/signup"}
        variant={props.variant}
        className={props.className}
      >
        {props.guestLabel}
      </CtaLink>
    );
  }
  return <SessionCtaLinkQuery {...props} />;
}
