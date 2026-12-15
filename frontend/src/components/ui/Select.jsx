export default function Select({
  label,
  error,
  id,
  options = [],
  className = '',
  ...props
}) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-xs font-medium text-[#94A3B8]">
          {label}
        </label>
      )}
      <select
        id={id}
        className={`w-full rounded-md bg-[#0B111C] border px-3 py-2 text-sm text-[#E8EDF5] focus:outline-none focus:ring-1 focus:ring-[#56C7DF] ${
          error ? 'border-rose-500/70' : 'border-[#263345] focus:border-[#56C7DF]'
        } ${className}`}
        {...props}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value} className="bg-[#101826] text-[#E8EDF5]">
            {opt.label}
          </option>
        ))}
      </select>
      {error && <p className="text-xs text-rose-400">{error}</p>}
    </div>
  );
}
