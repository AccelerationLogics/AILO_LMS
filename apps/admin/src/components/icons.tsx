import * as React from 'react';

export interface IconProps {
  readonly className?: string;
}

function SvgBase({
  className = 'h-4 w-4',
  children,
}: {
  readonly className?: string;
  readonly children: React.ReactNode;
}): React.JSX.Element {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {children}
    </svg>
  );
}

export function ShieldAlertIcon({ className }: IconProps): React.JSX.Element {
  return (
    <SvgBase className={className}>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <path d="M12 8v4" />
      <path d="M12 16h.01" />
    </SvgBase>
  );
}

export function ArrowUpIcon({ className }: IconProps): React.JSX.Element {
  return (
    <SvgBase className={className}>
      <path d="m18 15-6-6-6 6" />
    </SvgBase>
  );
}

export function ArrowDownIcon({ className }: IconProps): React.JSX.Element {
  return (
    <SvgBase className={className}>
      <path d="m6 9 6 6 6-6" />
    </SvgBase>
  );
}

export function GripIcon({ className }: IconProps): React.JSX.Element {
  return (
    <SvgBase className={className}>
      <circle cx="9" cy="6" r="1" />
      <circle cx="9" cy="12" r="1" />
      <circle cx="9" cy="18" r="1" />
      <circle cx="15" cy="6" r="1" />
      <circle cx="15" cy="12" r="1" />
      <circle cx="15" cy="18" r="1" />
    </SvgBase>
  );
}

export function PlusIcon({ className }: IconProps): React.JSX.Element {
  return (
    <SvgBase className={className}>
      <path d="M5 12h14" />
      <path d="M12 5v14" />
    </SvgBase>
  );
}

export function TrashIcon({ className }: IconProps): React.JSX.Element {
  return (
    <SvgBase className={className}>
      <path d="M3 6h18" />
      <path d="M8 6V4h8v2" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
    </SvgBase>
  );
}

export function PencilIcon({ className }: IconProps): React.JSX.Element {
  return (
    <SvgBase className={className}>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </SvgBase>
  );
}

export function PinIcon({ className }: IconProps): React.JSX.Element {
  return (
    <SvgBase className={className}>
      <path d="M12 21s-6-4.35-6-10a6 6 0 1 1 12 0c0 5.65-6 10-6 10Z" />
      <circle cx="12" cy="11" r="2" />
    </SvgBase>
  );
}

export function UndoIcon({ className }: IconProps): React.JSX.Element {
  return (
    <SvgBase className={className}>
      <path d="M9 14 4 9l5-5" />
      <path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5v0a5.5 5.5 0 0 1-5.5 5.5H11" />
    </SvgBase>
  );
}

export function SearchIcon({ className }: IconProps): React.JSX.Element {
  return (
    <SvgBase className={className}>
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </SvgBase>
  );
}

export function VideoIcon({ className }: IconProps): React.JSX.Element {
  return (
    <SvgBase className={className}>
      <path d="m16 13 5.2 3a1 1 0 0 0 1.5-.87V8.87a1 1 0 0 0-1.5-.87L16 11" />
      <rect width="14" height="12" x="2" y="6" rx="2" />
    </SvgBase>
  );
}

export function FileTextIcon({ className }: IconProps): React.JSX.Element {
  return (
    <SvgBase className={className}>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="M14 2v6h6" />
      <path d="M8 13h8" />
      <path d="M8 17h8" />
    </SvgBase>
  );
}

export function CheckIcon({ className }: IconProps): React.JSX.Element {
  return (
    <SvgBase className={className}>
      <path d="M20 6 9 17l-5-5" />
    </SvgBase>
  );
}

export function SparklesIcon({ className }: IconProps): React.JSX.Element {
  return (
    <SvgBase className={className}>
      <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z" />
    </SvgBase>
  );
}
