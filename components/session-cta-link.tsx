"use client";

import Link from "next/link";
import { QueryClientContext } from "@tanstack/react-query";
import { useContext } from "react";
import { buttonStyles, type ButtonVariant } from "@/components/ui/button-styles";
import { useSessionQuery } from "@/features/auth/hooks";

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
  if (session.isPending) {
    return (
      <span aria-hidden className="inline-flex h-control w-36 animate-pulse bg-[var(--elev)]" />
    );
  }
  return (
    <CtaLink href={session.data ? signedInHref : guestHref} variant={variant} className={className}>
      {session.data ? signedInLabel : guestLabel}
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
