import { AlertTriangle, Inbox } from 'lucide-react';
import Button from './Button';

export function EmptyState({
  title = 'No data available',
  description = 'There are no records to display yet.',
  action = null,
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-10 px-4 border border-dashed border-[#263345] rounded-lg bg-[#101826]/50">
      <Inbox className="w-8 h-8 text-[#64748B] mb-2.5" />
      <h3 className="text-sm font-semibold text-[#E8EDF5]">{title}</h3>
      <p className="text-xs text-[#94A3B8] mt-1 max-w-sm">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = 'Failed to load data',
  message = 'An unexpected error occurred.',
  onRetry = null,
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-8 px-4 border border-rose-500/30 rounded-lg bg-rose-500/5">
      <AlertTriangle className="w-7 h-7 text-rose-400 mb-2" />
      <h3 className="text-sm font-semibold text-[#E8EDF5]">{title}</h3>
      <p className="text-xs text-[#94A3B8] mt-1 max-w-md">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry} className="mt-4">
          Retry
        </Button>
      )}
    </div>
  );
}
