import { Loader2 } from 'lucide-react';

export function Spinner({ label = 'Loading...' }) {
  return (
    <div className="flex items-center justify-center gap-2 py-8 text-sm text-[#94A3B8]">
      <Loader2 className="w-4 h-4 animate-spin text-[#56C7DF]" />
      <span>{label}</span>
    </div>
  );
}

export function Skeleton({ className = 'h-4 w-full' }) {
  return (
    <div
      className={`animate-pulse motion-reduce:animate-none rounded bg-[#263345]/50 ${className}`}
      aria-hidden="true"
    />
  );
}
