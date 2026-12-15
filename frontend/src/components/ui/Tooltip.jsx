export default function Tooltip({ content, children }) {
  return (
    <div className="relative group inline-flex">
      {children}
      {content && (
        <div
          role="tooltip"
          className="pointer-events-none opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-150 absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 z-40 whitespace-nowrap rounded bg-[#101826] border border-[#263345] px-2.5 py-1 text-[11px] text-[#E8EDF5] shadow-lg"
        >
          {content}
        </div>
      )}
    </div>
  );
}
