import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary:
    'bg-[#56C7DF] text-[#0B111C] font-semibold hover:bg-[#46b7cf] border border-[#56C7DF]',
  secondary:
    'bg-[#151F2E] text-[#E8EDF5] hover:bg-[#1c293c] border border-[#263345]',
  ghost:
    'bg-transparent text-[#94A3B8] hover:text-[#E8EDF5] hover:bg-[#151F2E] border border-transparent',
  danger:
    'bg-rose-500/15 text-rose-300 hover:bg-rose-500/25 border border-rose-500/40',
};

const SIZES = {
  sm: 'px-2.5 py-1.5 text-xs',
  md: 'px-3.5 py-2 text-sm',
  lg: 'px-4 py-2.5 text-sm',
};

export default function Button({
  children,
  as: Component = 'button',
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  type = 'button',
  ...props
}) {
  return (
    <Component
      {...(Component === 'button' ? { type, disabled: disabled || loading } : {})}
      className={`inline-flex items-center justify-center gap-2 rounded-full transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8166F5] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0E0F12] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
      {children}
    </Component>
  );
}
