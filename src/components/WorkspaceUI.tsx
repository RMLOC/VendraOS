import React from 'react';
import './workspace.css';

const paths = {
  grid: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  sale: 'M3 4h3l2 11h11l2-8H7 M9 20h.01 M18 20h.01',
  cash: 'M3 6h18v13H3z M3 10h18 M7 15h3',
  order: 'M7 3h8l4 4v14H5V3z M14 3v5h5 M8 12h8 M8 16h8',
  trend: 'M3 18l6-6 4 4 8-10 M15 6h6v6',
  box: 'M3 8l9-5 9 5-9 5z M3 8v9l9 5 9-5V8 M12 13v9',
  plus: 'M12 5v14 M5 12h14',
} as const;
export type WorkspaceIconName = keyof typeof paths;
export function WorkspaceIcon({ name, size = 20 }: { name: WorkspaceIconName; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>;
}
export function WorkspaceHeading({ eyebrow, title, description, children }: {
  eyebrow: string; title: string; description: string; children?: React.ReactNode;
}) {
  return <header className="workspace-heading">
    <div><div className="workspace-eyebrow"><span />{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>
    {children && <div className="workspace-heading-actions">{children}</div>}
  </header>;
}
