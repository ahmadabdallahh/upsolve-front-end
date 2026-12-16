import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function ReportSection({
  id,
  index,
  eyebrow,
  title,
  description,
  children,
  className,
}: {
  id: string;
  index?: string;
  eyebrow?: string;
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
}) {
  const headingId = `${id}-heading`;
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className={cn("grid scroll-mt-24 gap-6 border-t border-[var(--line-2)] pt-10", className)}
    >
      <header className="grid gap-2">
        {eyebrow ? (
          <p className="eyebrow flex items-center gap-2">
            <span className="inline-block size-2.5 bg-[var(--accent)]" aria-hidden />
            {index ? `${index} / ` : ""}
            {eyebrow}
          </p>
        ) : null}
        <h2
          id={headingId}
          className="text-3xl font-extrabold uppercase leading-[0.98] tracking-[-0.04em] sm:text-4xl"
        >
          {title}
        </h2>
        {description ? <p className="max-w-3xl text-sm leading-6 text-[var(--text-2)]">{description}</p> : null}
      </header>
      {children}
    </section>
  );
}

export function Panel({
  children,
  className,
  as: Tag = "div",
}: {
  children: ReactNode;
  className?: string;
  as?: "div" | "article" | "aside";
}) {
  return <Tag className={cn("border border-[var(--line)] bg-[var(--surface)]", className)}>{children}</Tag>;
}

export function DataNote({ children }: { children: ReactNode }) {
  return <p className="text-sm leading-6 text-[var(--text-2)]">{children}</p>;
}
