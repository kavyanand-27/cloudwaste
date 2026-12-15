import { forwardRef } from 'react';

const Input = forwardRef(function Input(
  { label, error, helperText, id, className = '', rightElement = null, ...props },
  ref
) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-xs font-medium text-[#94A3B8]">
          {label}
        </label>
      )}
      <div className="relative">
        <input
          ref={ref}
          id={id}
          aria-describedby={id && (error || helperText) ? `${id}-hint` : undefined}
          className={`w-full rounded-md bg-[#0B111C] border px-3 py-2 text-sm text-[#E8EDF5] placeholder:text-[#64748B] focus:outline-none focus:ring-1 focus:ring-[#56C7DF] transition-colors ${
            error ? 'border-rose-500/70' : 'border-[#263345] focus:border-[#56C7DF]'
          } ${rightElement ? 'pr-10' : ''} ${className}`}
          {...props}
        />
        {rightElement && (
          <div className="absolute inset-y-0 right-0 flex items-center pr-2.5">
            {rightElement}
          </div>
        )}
      </div>
      {error && <p id={id ? `${id}-hint` : undefined} className="text-xs text-rose-400">{error}</p>}
      {!error && helperText && <p id={id ? `${id}-hint` : undefined} className="text-xs text-[#64748B]">{helperText}</p>}
    </div>
  );
});

export default Input;
