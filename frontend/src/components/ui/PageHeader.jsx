export default function PageHeader({ title, description, actions = null }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-[#263345] mb-5">
      <div>
        <h1 className="text-lg font-semibold text-[#E8EDF5] tracking-tight">
          {title}
        </h1>
        {description && (
          <p className="text-xs text-[#94A3B8] mt-0.5">{description}</p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
    </div>
  );
}
