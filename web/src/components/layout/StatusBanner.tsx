import type { ReactNode } from 'react';

export function StatusBanner({ children }: { children: ReactNode }) {
  return (
    <div
      role="status"
      className="mb-4 flex items-center gap-2 rounded-lg border border-border bg-muted/50 px-3 py-2 text-sm text-muted-foreground"
    >
      {children}
    </div>
  );
}
