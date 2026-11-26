import type { ReactNode } from "react";

type PageHeaderProps = { title: string; children?: ReactNode };

/** Plain page title + optional one-line helper copy. */
export function PageHeader({ title, children }: PageHeaderProps) {
  return (
    <header className="mb-5 lg:mb-7">
      <h1 className="text-[26px] font-extrabold tracking-[-0.02em] text-ink lg:text-[32px]">{title}</h1>
      {children ? <p className="mt-1 max-w-prose text-[15px] text-ink-muted">{children}</p> : null}
    </header>
  );
}
