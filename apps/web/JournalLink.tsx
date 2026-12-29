import type { ReactNode } from "react";

// Navigating this tab can discard a session-only import or unsaved recap edits.
export function JournalLink({
  href,
  children,
  separate = true,
}: {
  href: string;
  children: ReactNode;
  separate?: boolean;
}) {
  if (!separate) return <a href={href}>{children}</a>;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
      <span className="sr"> (opens in a new tab)</span>
    </a>
  );
}
