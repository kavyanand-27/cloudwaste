const formatUsd = (amount) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);

export default function KpiCards({ summary }) {
  const spending = summary?.spending || {};
  const totalResources = summary?.totalResources || 0;
  const reviewCount = summary?.resourcesRequiringOptimization || 0;
  const currentSpend = Number(spending.currentMonthlySpending) || 0;
  const monthlySavings = Number(spending.potentialMonthlySavings) || 0;

  const savingsSharePct =
    currentSpend > 0 ? Math.min(100, (monthlySavings / currentSpend) * 100) : 0;
  const reviewPct =
    totalResources > 0 ? Math.min(100, (reviewCount / totalResources) * 100) : 0;

  const cards = [
    {
      label: 'Monthly Cloud Spending',
      value: formatUsd(currentSpend),
      subtext: `Across ${totalResources} cloud resource${totalResources === 1 ? '' : 's'}`,
      accent: 'text-[#E8EDF5]',
      barColor: null,
      pct: null,
    },
    {
      label: 'Est. Monthly Savings',
      value: formatUsd(monthlySavings),
      subtext: `Rightsizing ${formatUsd(spending.rightsizingMonthlySavings)} · Idle ${formatUsd(spending.conditionalIdleMonthlySavings)}`,
      accent: 'text-[#34D399]',
      barColor: 'bg-[#34D399]',
      pct: savingsSharePct,
    },
    {
      label: 'Est. Annual Savings',
      value: formatUsd(spending.potentialAnnualSavings),
      subtext: 'Advisory 12-month projection',
      accent: 'text-[#34D399]',
      barColor: null,
      pct: null,
    },
    {
      label: 'Resources Requiring Review',
      value: `${reviewCount} / ${totalResources}`,
      subtext: `${summary?.analyzedResources || 0} analyzed`,
      accent: 'text-[#56C7DF]',
      barColor: 'bg-[#9B8AFB]',
      pct: reviewPct,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {cards.map((card) => (
        <div
          key={card.label}
          className="bg-[#151F2E] border border-[#1F2D42] rounded-lg p-5 flex flex-col justify-between gap-3"
        >
          <span className="text-xs font-medium text-[#94A3B8]">{card.label}</span>
          <div className={`text-[28px] leading-none font-bold font-mono-tabular tracking-tight ${card.accent}`}>
            {card.value}
          </div>
          <div className="space-y-2">
            <p className="text-[11px] text-[#94A3B8] truncate">{card.subtext}</p>
            {card.barColor && card.pct !== null && (
              <div className="h-1 w-full rounded-full bg-[#0B111C] overflow-hidden">
                <div
                  className={`h-full ${card.barColor} opacity-80 transition-all duration-300`}
                  style={{ width: `${card.pct}%` }}
                />
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
