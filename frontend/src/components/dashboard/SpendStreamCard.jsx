const fmtUsd = (v) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(v) || 0);

export default function SpendStreamCard({ summary }) {
  const spending = summary?.spending || {};
  const current = Number(spending.currentMonthlySpending) || 0;
  const projected = Number(spending.estimatedOptimizedMonthlySpending) || 0;
  const rightsizing = Number(spending.rightsizingMonthlySavings) || 0;
  const idle = Number(spending.conditionalIdleMonthlySavings) || 0;
  const monthlySavings = Number(spending.potentialMonthlySavings) || 0;
  const annualSavings = Number(spending.potentialAnnualSavings) || 0;
  const reductionPct = current > 0 ? (monthlySavings / current) * 100 : 0;

  const totalResources = summary?.totalResources || 0;
  const reviewCount = summary?.resourcesRequiringOptimization || 0;

  const projectedPct = current > 0 ? Math.max(0, (projected / current) * 100) : 100;
  const rightsizingPct = current > 0 ? Math.max(0, (rightsizing / current) * 100) : 0;
  const idlePct = current > 0 ? Math.max(0, (idle / current) * 100) : 0;

  return (
    <section className="rounded-2xl bg-[#141518] border border-[#262830] p-5 sm:p-6 text-[#F4F4F5] space-y-5">
      <div className="text-xs font-medium text-[#9CA3AF]">
        Spend stream · where this month&apos;s {fmtUsd(current)} could go (estimate)
      </div>

      {/* Visual Spend Flow Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <div className="lg:col-span-9 space-y-2">
          <div className="h-14 w-full rounded-xl bg-[var(--cw-violet-surface)] px-4 flex items-center justify-between">
            <div>
              <div className="text-xl sm:text-2xl font-bold font-mono-tabular text-white">
                {fmtUsd(current)}
              </div>
              <div className="text-[11px] text-white">Monthly spending today</div>
            </div>
            <span className="text-xs font-mono-tabular text-white">100%</span>
          </div>

          <div className="h-8 w-full rounded-lg bg-[#22242A] overflow-hidden flex">
            <div
              className="h-full bg-[#3F424D] transition-all duration-300"
              style={{ width: `${projectedPct}%` }}
              title={`Projected monthly: ${fmtUsd(projected)}`}
            />
            {rightsizing > 0 && (
              <div
                className="h-full bg-[#D4F34A] transition-all duration-300"
                style={{ width: `${rightsizingPct}%` }}
                title={`Rightsizing: ${fmtUsd(rightsizing)}`}
              />
            )}
            {idle > 0 && (
              <div
                className="h-full bg-[#9CA3AF] transition-all duration-300"
                style={{ width: `${idlePct}%` }}
                title={`Conditional idle: ${fmtUsd(idle)}`}
              />
            )}
          </div>
        </div>

        <div className="lg:col-span-3 space-y-2 pl-0 lg:pl-2">
          <div>
            <div className="text-xl font-bold font-mono-tabular text-white">
              {fmtUsd(projected)}
            </div>
            <div className="text-[11px] text-[#9CA3AF]">Projected monthly</div>
          </div>
          <div className="space-y-1 text-xs font-mono-tabular">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#D4F34A] shrink-0" />
              <span className="text-[#D4F34A]">{fmtUsd(rightsizing)} Rightsizing</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#9CA3AF] shrink-0" />
              <span className="text-[#9CA3AF]">{fmtUsd(idle)} Conditional idle</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-3 border-t border-[#262830] text-xs">
        <div>
          <span className="text-[#9CA3AF] mr-2">Saving / month</span>
          <span className="font-mono-tabular font-semibold text-[#D4F34A] text-sm">
            {fmtUsd(monthlySavings)}
          </span>
        </div>
        <div>
          <span className="text-[#9CA3AF] mr-2">Saving / year</span>
          <span className="font-mono-tabular font-semibold text-[#D4F34A] text-sm">
            {fmtUsd(annualSavings)}
          </span>
        </div>
        <div>
          <span className="text-[#9CA3AF] mr-2">Reduction</span>
          <span className="font-mono-tabular font-semibold text-[#D4F34A] text-sm">
            {reductionPct.toFixed(2)}%
          </span>
        </div>
        <div>
          <span className="text-[#9CA3AF] mr-2">Need review</span>
          <span className="font-mono-tabular font-semibold text-white text-sm">
            {reviewCount} of {totalResources}
          </span>
        </div>
      </div>
    </section>
  );
}
