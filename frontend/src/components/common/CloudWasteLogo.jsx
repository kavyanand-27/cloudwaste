export default function CloudWasteLogo({ collapsed = false, size = 'md' }) {
  const iconSize = size === 'sm' ? 'w-7 h-7' : 'w-8 h-8';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${iconSize} shrink-0`}
        aria-hidden="true"
      >
        <rect
          x="1"
          y="1"
          width="34"
          height="34"
          rx="7"
          fill="#151F2E"
          stroke="#263345"
          strokeWidth="1.5"
        />
        <path
          d="M10.5 23.5H25.2C27.3 23.5 29 21.8 29 19.7C29 17.8 27.6 16.2 25.8 16C25.2 12.6 22.3 10 18.7 10C15.6 10 12.9 11.9 11.9 14.7C9.6 15 7.8 17 7.8 19.4C7.8 21.7 9 23.5 10.5 23.5Z"
          stroke="#56C7DF"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <rect x="13" y="18" width="2.5" height="5.5" rx="0.6" fill="#56C7DF" />
        <rect x="17" y="15.5" width="2.5" height="8" rx="0.6" fill="#34D399" />
        <rect x="21" y="19.5" width="2.5" height="4" rx="0.6" fill="#9B8AFB" />
      </svg>

      {!collapsed && (
        <div className="flex flex-col leading-none">
          <span className="text-[15px] font-semibold tracking-tight text-[#E8EDF5]">
            Cloud<span className="text-[#56C7DF]">Waste</span>
          </span>
          <span className="text-[10px] font-mono-tabular uppercase tracking-widest text-[#94A3B8] mt-0.5">
            FinOps Console
          </span>
        </div>
      )}
    </div>
  );
}
