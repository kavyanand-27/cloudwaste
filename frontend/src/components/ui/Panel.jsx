export default function Panel({
  title,
  subtitle,
  actions = null,
  children,
  className = '',
  noPadding = false,
}) {
  return (
    <section
      className={`bg-[#151F2E] border border-[#1F2D42] rounded-2xl ${className}`}
    >
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-[#1F2D42]">
          <div>
            {title && (
              <h2 className="text-sm font-semibold text-[#E8EDF5] tracking-tight">
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="text-xs text-[#94A3B8] mt-0.5">{subtitle}</p>
            )}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className={noPadding ? '' : 'p-5'}>{children}</div>
    </section>
  );
}
